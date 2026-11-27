// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {OndixQuorumMath as Q} from "./OndixQuorumMath.sol";

/// @title OndixEvidenceLedger
/// @notice A public evidence ledger for research claims. A claim is one number from one paper (its table or figure, the metric,
/// the value claimed) registered with the terms of its check: how close counts as exact, the tolerance, and how many independent
/// reruns must agree (the quorum). Rerunners post attestations: the hash of their rerun report and the result they got. The
/// contract classes each result against the claim (exact / within tolerance / outside) and derives the verdict from the counted
/// attestations. Attestations can be revoked by their author; the registrant or another attester of the same claim can dispute
/// one, and a disputed attestation stops counting until every dispute on it is withdrawn. Events are the evidence trail.
///
/// No funds, no tokens, not payable, no admin, no upgrade. Reports stay off chain; only their hashes are recorded. The ledger
/// records what people attested; it does not check that a report is true.
contract OndixEvidenceLedger {
    uint8 public constant MAX_QUORUM = 16;
    uint16 public constant MAX_ATTESTERS = 1000;

    // Reason bits returned by the check views and carried by Refused(bits).
    uint256 public constant R_NO_CLAIM = 1 << 0;
    uint256 public constant R_ZERO_HASH = 1 << 1;
    uint256 public constant R_BAD_QUORUM = 1 << 2;
    uint256 public constant R_BAND_OVER_TOLERANCE = 1 << 3;
    uint256 public constant R_TERMS_TAKEN = 1 << 4;
    uint256 public constant R_IS_REGISTRANT = 1 << 5;
    uint256 public constant R_ALREADY_ACTIVE = 1 << 6;
    uint256 public constant R_NOT_ACTIVE = 1 << 7;
    uint256 public constant R_NOT_PARTICIPANT = 1 << 8;
    uint256 public constant R_SELF_DISPUTE = 1 << 9;
    uint256 public constant R_ALREADY_DISPUTED = 1 << 10;
    uint256 public constant R_NO_DISPUTE = 1 << 11;
    uint256 public constant R_ATTESTER_CAP = 1 << 12;

    uint8 internal constant ST_NONE = 0;
    uint8 internal constant ST_ACTIVE = 1;
    uint8 internal constant ST_REVOKED = 2;

    struct ClaimInit {
        bytes32 claimHash; // keccak256 of the canonical claim record (paper, table, metric, value, data and code versions)
        bytes32 sourceHash; // keccak256 of the paper's DOI or URL
        bytes32 metric; // short label, e.g. "accuracy %"
        int64 claimedValue; // metric x 1e6
        uint64 exactBand; // metric x 1e6
        uint64 tolerance; // metric x 1e6, >= exactBand
        uint8 quorum; // 1 .. MAX_QUORUM agreeing attestations
    }

    struct Claim {
        address registrant;
        uint64 registeredAt;
        uint8 quorum;
        uint8 verdict;
        uint16 exactN;
        uint16 withinN;
        uint16 outsideN;
        uint16 attesterCount;
        int64 claimedValue;
        uint64 exactBand;
        uint64 tolerance;
        bytes32 claimHash;
        bytes32 sourceHash;
        bytes32 metric;
    }

    struct Attestation {
        uint8 status;
        uint8 class;
        uint16 openDisputes;
        uint32 round;
        int64 result;
        uint64 attestedAt;
        bytes32 reportHash;
    }

    uint256 public claimCount;
    mapping(uint256 => Claim) internal _claims;
    mapping(bytes32 => uint256) public claimIdOfTerms;
    mapping(uint256 => mapping(address => Attestation)) internal _att;
    mapping(uint256 => address[]) internal _attesters;
    // claimId => attester => round => disputer => open
    mapping(uint256 => mapping(address => mapping(uint32 => mapping(address => bool)))) internal _disputes;

    event ClaimRegistered(
        uint256 indexed claimId,
        address indexed registrant,
        bytes32 indexed claimHash,
        bytes32 sourceHash,
        bytes32 metric,
        int64 claimedValue,
        uint64 exactBand,
        uint64 tolerance,
        uint8 quorum
    );
    event Attested(uint256 indexed claimId, address indexed attester, bytes32 indexed reportHash, int64 result, uint8 class, uint32 round);
    event Revoked(uint256 indexed claimId, address indexed attester, uint32 round);
    event Disputed(uint256 indexed claimId, address indexed attester, address indexed disputer, bytes32 reasonHash, uint32 round);
    event DisputeWithdrawn(uint256 indexed claimId, address indexed attester, address indexed disputer, uint32 round);
    event VerdictChanged(uint256 indexed claimId, uint8 previous, uint8 current, uint16 exactN, uint16 withinN, uint16 outsideN);

    error Refused(uint256 bits);

    // ------------------------------------------------------------------ writes

    function registerClaim(ClaimInit calldata c) external returns (uint256 claimId) {
        uint256 bits = checkRegister(c);
        if (bits != 0) revert Refused(bits);
        claimId = ++claimCount;
        claimIdOfTerms[termsKey(c)] = claimId;
        Claim storage s = _claims[claimId];
        s.registrant = msg.sender;
        s.registeredAt = uint64(block.timestamp);
        s.quorum = c.quorum;
        s.claimedValue = c.claimedValue;
        s.exactBand = c.exactBand;
        s.tolerance = c.tolerance;
        s.claimHash = c.claimHash;
        s.sourceHash = c.sourceHash;
        s.metric = c.metric;
        emit ClaimRegistered(claimId, msg.sender, c.claimHash, c.sourceHash, c.metric, c.claimedValue, c.exactBand, c.tolerance, c.quorum);
    }

    function attest(uint256 claimId, bytes32 reportHash, int64 result) external returns (uint8 class) {
        (uint256 bits, uint8 predicted) = checkAttest(claimId, msg.sender, reportHash, result);
        if (bits != 0) revert Refused(bits);
        Claim storage c = _claims[claimId];
        Attestation storage a = _att[claimId][msg.sender];
        if (a.round == 0) {
            _attesters[claimId].push(msg.sender);
            c.attesterCount += 1;
        }
        a.round += 1;
        a.status = ST_ACTIVE;
        a.class = predicted;
        a.openDisputes = 0;
        a.result = result;
        a.attestedAt = uint64(block.timestamp);
        a.reportHash = reportHash;
        _count(c, predicted, true);
        emit Attested(claimId, msg.sender, reportHash, result, predicted, a.round);
        _settle(claimId, c);
        return predicted;
    }

    function revoke(uint256 claimId) external {
        Attestation storage a = _att[claimId][msg.sender];
        if (a.status != ST_ACTIVE) revert Refused(claimId == 0 || claimId > claimCount ? R_NO_CLAIM : R_NOT_ACTIVE);
        Claim storage c = _claims[claimId];
        a.status = ST_REVOKED;
        if (a.openDisputes == 0) _count(c, a.class, false);
        emit Revoked(claimId, msg.sender, a.round);
        _settle(claimId, c);
    }

    function dispute(uint256 claimId, address attester, bytes32 reasonHash) external {
        uint256 bits = checkDispute(claimId, msg.sender, attester);
        if (reasonHash == bytes32(0)) bits |= R_ZERO_HASH;
        if (bits != 0) revert Refused(bits);
        Claim storage c = _claims[claimId];
        Attestation storage a = _att[claimId][attester];
        _disputes[claimId][attester][a.round][msg.sender] = true;
        a.openDisputes += 1;
        if (a.openDisputes == 1) _count(c, a.class, false);
        emit Disputed(claimId, attester, msg.sender, reasonHash, a.round);
        _settle(claimId, c);
    }

    function withdrawDispute(uint256 claimId, address attester) external {
        Attestation storage a = _att[claimId][attester];
        if (!_disputes[claimId][attester][a.round][msg.sender]) revert Refused(R_NO_DISPUTE);
        Claim storage c = _claims[claimId];
        _disputes[claimId][attester][a.round][msg.sender] = false;
        a.openDisputes -= 1;
        if (a.openDisputes == 0 && a.status == ST_ACTIVE) _count(c, a.class, true);
        emit DisputeWithdrawn(claimId, attester, msg.sender, a.round);
        _settle(claimId, c);
    }

    // ------------------------------------------------------------------ checks (shown before signing)

    function termsKey(ClaimInit calldata c) public pure returns (bytes32) {
        return keccak256(abi.encode(c.claimHash, c.claimedValue, c.exactBand, c.tolerance, c.quorum));
    }

    function checkRegister(ClaimInit calldata c) public view returns (uint256 bits) {
        if (c.claimHash == bytes32(0)) bits |= R_ZERO_HASH;
        if (c.quorum == 0 || c.quorum > MAX_QUORUM) bits |= R_BAD_QUORUM;
        if (c.exactBand > c.tolerance) bits |= R_BAND_OVER_TOLERANCE;
        if (claimIdOfTerms[termsKey(c)] != 0) bits |= R_TERMS_TAKEN;
    }

    function checkAttest(uint256 claimId, address attester, bytes32 reportHash, int64 result) public view returns (uint256 bits, uint8 predicted) {
        if (claimId == 0 || claimId > claimCount) return (R_NO_CLAIM, Q.CLASS_NONE);
        Claim storage c = _claims[claimId];
        Attestation storage a = _att[claimId][attester];
        if (reportHash == bytes32(0)) bits |= R_ZERO_HASH;
        if (attester == c.registrant) bits |= R_IS_REGISTRANT;
        if (a.status == ST_ACTIVE) bits |= R_ALREADY_ACTIVE;
        if (a.round == 0 && c.attesterCount >= MAX_ATTESTERS) bits |= R_ATTESTER_CAP;
        predicted = Q.classify(c.claimedValue, result, c.exactBand, c.tolerance);
    }

    function checkDispute(uint256 claimId, address disputer, address attester) public view returns (uint256 bits) {
        if (claimId == 0 || claimId > claimCount) return R_NO_CLAIM;
        Claim storage c = _claims[claimId];
        Attestation storage a = _att[claimId][attester];
        if (a.status != ST_ACTIVE) bits |= R_NOT_ACTIVE;
        if (disputer == attester) bits |= R_SELF_DISPUTE;
        if (disputer != c.registrant && _att[claimId][disputer].status != ST_ACTIVE) bits |= R_NOT_PARTICIPANT;
        if (a.status == ST_ACTIVE && _disputes[claimId][attester][a.round][disputer]) bits |= R_ALREADY_DISPUTED;
    }

    // ------------------------------------------------------------------ reads

    function claim(uint256 claimId) external view returns (Claim memory) {
        return _claims[claimId];
    }

    function attestation(uint256 claimId, address attester) external view returns (Attestation memory) {
        return _att[claimId][attester];
    }

    function isDisputing(uint256 claimId, address attester, address disputer) external view returns (bool) {
        return _disputes[claimId][attester][_att[claimId][attester].round][disputer];
    }

    function attesters(uint256 claimId, uint256 offset, uint256 limit) external view returns (address[] memory out) {
        address[] storage all = _attesters[claimId];
        if (offset >= all.length) return new address[](0);
        uint256 end = offset + limit > all.length ? all.length : offset + limit;
        out = new address[](end - offset);
        for (uint256 i = offset; i < end; i++) out[i - offset] = all[i];
    }

    function contested(uint256 claimId) external view returns (bool) {
        Claim storage c = _claims[claimId];
        return Q.contested(c.exactN, c.withinN, c.outsideN, c.quorum);
    }

    // ------------------------------------------------------------------ internal

    function _count(Claim storage c, uint8 class, bool add) private {
        if (class == Q.CLASS_EXACT) c.exactN = add ? c.exactN + 1 : c.exactN - 1;
        else if (class == Q.CLASS_WITHIN) c.withinN = add ? c.withinN + 1 : c.withinN - 1;
        else if (class == Q.CLASS_OUTSIDE) c.outsideN = add ? c.outsideN + 1 : c.outsideN - 1;
    }

    function _settle(uint256 claimId, Claim storage c) private {
        uint8 next = Q.verdict(c.exactN, c.withinN, c.outsideN, c.quorum);
        if (next != c.verdict) {
            emit VerdictChanged(claimId, c.verdict, next, c.exactN, c.withinN, c.outsideN);
            c.verdict = next;
        }
    }
}
