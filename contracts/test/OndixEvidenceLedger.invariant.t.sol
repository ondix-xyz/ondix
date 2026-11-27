// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {OndixEvidenceLedger as L} from "../src/OndixEvidenceLedger.sol";
import {OndixQuorumMath as Q} from "../src/OndixQuorumMath.sol";

/// Random attest / revoke / dispute / withdraw sequences by five actors on two claims.
contract OndixLedgerActor is Test {
    L public ledger;
    address[5] public actors = [address(0x1001), address(0x1002), address(0x1003), address(0x1004), address(0x1005)];
    address public registrant = address(0x1000);

    constructor(L l) {
        ledger = l;
        vm.startPrank(registrant);
        ledger.registerClaim(L.ClaimInit(keccak256("c1"), keccak256("s"), bytes32("acc"), 82_700_000, 50_000, 2_000_000, 2));
        ledger.registerClaim(L.ClaimInit(keccak256("c2"), keccak256("s"), bytes32("acc"), 77_100_000, 50_000, 1_000_000, 1));
        vm.stopPrank();
    }

    function _who(uint256 s) internal view returns (address) {
        return actors[s % 5];
    }

    function attest(uint256 who, uint256 claimId, int64 result) external {
        claimId = bound(claimId, 1, 2);
        result = int64(bound(result, 70_000_000, 90_000_000));
        vm.prank(_who(who));
        try ledger.attest(claimId, keccak256(abi.encode(who, result)), result) {} catch {}
    }

    function revoke(uint256 who, uint256 claimId) external {
        claimId = bound(claimId, 1, 2);
        vm.prank(_who(who));
        try ledger.revoke(claimId) {} catch {}
    }

    function dispute(uint256 who, uint256 target, uint256 claimId, bool asRegistrant) external {
        claimId = bound(claimId, 1, 2);
        vm.prank(asRegistrant ? registrant : _who(who));
        try ledger.dispute(claimId, _who(target), keccak256("why")) {} catch {}
    }

    function withdraw(uint256 who, uint256 target, uint256 claimId, bool asRegistrant) external {
        claimId = bound(claimId, 1, 2);
        vm.prank(asRegistrant ? registrant : _who(who));
        try ledger.withdrawDispute(claimId, _who(target)) {} catch {}
    }
}

contract OndixEvidenceLedgerInvariantTest is Test {
    L ledger;
    OndixLedgerActor actor;

    function setUp() public {
        ledger = new L();
        actor = new OndixLedgerActor(ledger);
        targetContract(address(actor));
    }

    /// The stored counters always equal the active, undisputed attestations of each class, and the verdict follows them.
    function invariant_counts_and_verdict_follow_attestations() public view {
        for (uint256 id = 1; id <= 2; id++) {
            uint256 e;
            uint256 w;
            uint256 o;
            for (uint256 i = 0; i < 5; i++) {
                L.Attestation memory a = ledger.attestation(id, actor.actors(i));
                if (a.status != 1 || a.openDisputes != 0) continue;
                if (a.class == Q.CLASS_EXACT) e++;
                else if (a.class == Q.CLASS_WITHIN) w++;
                else if (a.class == Q.CLASS_OUTSIDE) o++;
            }
            L.Claim memory c = ledger.claim(id);
            assertEq(c.exactN, e);
            assertEq(c.withinN, w);
            assertEq(c.outsideN, o);
            assertEq(c.verdict, Q.verdict(e, w, o, c.quorum));
        }
    }

    /// The registrant never becomes an attester, and the ledger never holds ether.
    function invariant_registrant_never_attests_and_no_balance() public view {
        assertEq(ledger.attestation(1, actor.registrant()).status, 0);
        assertEq(ledger.attestation(2, actor.registrant()).status, 0);
        assertEq(address(ledger).balance, 0);
        assertEq(ledger.claimCount(), 2);
    }
}
