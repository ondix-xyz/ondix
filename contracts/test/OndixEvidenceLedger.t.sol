// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {OndixEvidenceLedger as L} from "../src/OndixEvidenceLedger.sol";
import {OndixQuorumMath as Q} from "../src/OndixQuorumMath.sol";

/// Exposes the library to the fuzzer.
contract OndixQuorumHarness {
    function classify(int64 c, int64 r, uint64 b, uint64 t) external pure returns (uint8) {
        return Q.classify(c, r, b, t);
    }

    function verdict(uint256 e, uint256 w, uint256 o, uint256 q) external pure returns (uint8) {
        return Q.verdict(e, w, o, q);
    }
}

contract OndixEvidenceLedgerTest is Test {
    L ledger;
    OndixQuorumHarness h;
    address reg = address(0xA11CE);
    address r1 = address(0xB0B1);
    address r2 = address(0xB0B2);
    address r3 = address(0xB0B3);
    address outsider = address(0xEEEE);

    // 82.7 % claimed, exact = rounding of one decimal (0.05), tolerance 2.0 points; metric in percent x 1e6.
    int64 constant CLAIMED = 82_700_000;
    uint64 constant BAND = 50_000;
    uint64 constant TOL = 2_000_000;

    function setUp() public {
        ledger = new L();
        h = new OndixQuorumHarness();
    }

    function _init(uint8 quorum) internal pure returns (L.ClaimInit memory c) {
        c = L.ClaimInit({
            claimHash: keccak256("sonar 1-NN 82.7"),
            sourceHash: keccak256("doi:10.1016/0893-6080(88)90023-8"),
            metric: bytes32("accuracy %"),
            claimedValue: CLAIMED,
            exactBand: BAND,
            tolerance: TOL,
            quorum: quorum
        });
    }

    function _register(uint8 quorum) internal returns (uint256 id) {
        vm.prank(reg);
        id = ledger.registerClaim(_init(quorum));
    }

    function test_register_records_terms_and_event() public {
        L.ClaimInit memory c = _init(2);
        vm.expectEmit(true, true, true, true);
        emit L.ClaimRegistered(1, reg, c.claimHash, c.sourceHash, c.metric, CLAIMED, BAND, TOL, 2);
        uint256 id = _register(2);
        assertEq(id, 1);
        L.Claim memory s = ledger.claim(id);
        assertEq(s.registrant, reg);
        assertEq(s.claimedValue, CLAIMED);
        assertEq(s.quorum, 2);
        assertEq(s.verdict, Q.VERDICT_PENDING);
    }

    function test_register_refuses_bad_terms() public {
        L.ClaimInit memory c = _init(0);
        c.claimHash = bytes32(0);
        c.exactBand = TOL + 1;
        uint256 want = ledger.R_ZERO_HASH() | ledger.R_BAD_QUORUM() | ledger.R_BAND_OVER_TOLERANCE();
        assertEq(ledger.checkRegister(c), want);
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, want));
        ledger.registerClaim(c);
        c = _init(17);
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_BAD_QUORUM()));
        ledger.registerClaim(c);
    }

    function test_register_refuses_taken_terms_but_allows_other_terms() public {
        _register(2);
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_TERMS_TAKEN()));
        vm.prank(outsider);
        ledger.registerClaim(_init(2));
        // Same claim hash with another quorum is a different set of terms.
        vm.prank(outsider);
        assertEq(ledger.registerClaim(_init(3)), 2);
    }

    function test_two_exact_attestations_reproduce() public {
        uint256 id = _register(2);
        vm.prank(r1);
        assertEq(ledger.attest(id, keccak256("report-1"), 82_692_307), Q.CLASS_EXACT);
        assertEq(ledger.claim(id).verdict, Q.VERDICT_PENDING);
        vm.expectEmit(true, false, false, true);
        emit L.VerdictChanged(id, Q.VERDICT_PENDING, Q.VERDICT_REPRODUCED, 2, 0, 0);
        vm.prank(r2);
        ledger.attest(id, keccak256("report-2"), 82_700_000);
        assertEq(ledger.claim(id).verdict, Q.VERDICT_REPRODUCED);
    }

    function test_mixed_exact_and_within_gives_within_tolerance() public {
        uint256 id = _register(2);
        vm.prank(r1);
        ledger.attest(id, keccak256("a"), 82_692_307);
        vm.prank(r2);
        assertEq(ledger.attest(id, keccak256("b"), 82_596_153), Q.CLASS_WITHIN);
        assertEq(ledger.claim(id).verdict, Q.VERDICT_WITHIN);
    }

    function test_outside_quorum_gives_not_reproduced_and_both_sides_is_pending() public {
        uint256 id = _register(1);
        vm.prank(r1);
        assertEq(ledger.attest(id, keccak256("a"), 59_711_538), Q.CLASS_OUTSIDE);
        assertEq(ledger.claim(id).verdict, Q.VERDICT_NOT_REPRODUCED);
        vm.prank(r2);
        ledger.attest(id, keccak256("b"), 82_700_000);
        assertTrue(ledger.contested(id));
        assertEq(ledger.claim(id).verdict, Q.VERDICT_PENDING);
    }

    function test_hostile_registrant_cannot_attest_own_claim() public {
        uint256 id = _register(1);
        (uint256 bits,) = ledger.checkAttest(id, reg, keccak256("x"), CLAIMED);
        assertEq(bits, ledger.R_IS_REGISTRANT());
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_IS_REGISTRANT()));
        vm.prank(reg);
        ledger.attest(id, keccak256("x"), CLAIMED);
    }

    function test_hostile_double_attest_zero_hash_and_missing_claim() public {
        uint256 id = _register(2);
        vm.prank(r1);
        ledger.attest(id, keccak256("a"), CLAIMED);
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_ALREADY_ACTIVE()));
        vm.prank(r1);
        ledger.attest(id, keccak256("b"), CLAIMED);
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_ZERO_HASH()));
        vm.prank(r2);
        ledger.attest(id, bytes32(0), CLAIMED);
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_NO_CLAIM()));
        vm.prank(r2);
        ledger.attest(99, keccak256("a"), CLAIMED);
        (uint256 bits,) = ledger.checkAttest(0, r2, keccak256("a"), CLAIMED);
        assertEq(bits, ledger.R_NO_CLAIM());
    }

    function test_revoke_uncounts_and_reattest_opens_a_new_round() public {
        uint256 id = _register(1);
        vm.prank(r1);
        ledger.attest(id, keccak256("a"), CLAIMED);
        assertEq(ledger.claim(id).verdict, Q.VERDICT_REPRODUCED);
        vm.prank(r1);
        ledger.revoke(id);
        assertEq(ledger.claim(id).exactN, 0);
        assertEq(ledger.claim(id).verdict, Q.VERDICT_PENDING);
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_NOT_ACTIVE()));
        vm.prank(r1);
        ledger.revoke(id);
        vm.prank(r1);
        ledger.attest(id, keccak256("a2"), 70_000_000);
        L.Attestation memory a = ledger.attestation(id, r1);
        assertEq(a.round, 2);
        assertEq(a.class, Q.CLASS_OUTSIDE);
        assertEq(ledger.claim(id).attesterCount, 1);
        address[] memory list = ledger.attesters(id, 0, 10);
        assertEq(list.length, 1);
        assertEq(ledger.claim(id).verdict, Q.VERDICT_NOT_REPRODUCED);
    }

    function test_dispute_freezes_count_until_every_dispute_is_withdrawn() public {
        uint256 id = _register(1);
        vm.prank(r1);
        ledger.attest(id, keccak256("a"), CLAIMED);
        vm.prank(r2);
        ledger.attest(id, keccak256("b"), CLAIMED);
        // Registrant and another attester both dispute r1.
        vm.prank(reg);
        ledger.dispute(id, r1, keccak256("seed not pinned"));
        vm.prank(r2);
        ledger.dispute(id, r1, keccak256("wrong split"));
        assertEq(ledger.claim(id).exactN, 1);
        assertEq(ledger.attestation(id, r1).openDisputes, 2);
        vm.prank(reg);
        ledger.withdrawDispute(id, r1);
        assertEq(ledger.claim(id).exactN, 1);
        vm.prank(r2);
        ledger.withdrawDispute(id, r1);
        assertEq(ledger.claim(id).exactN, 2);
    }

    function test_hostile_dispute_rules() public {
        uint256 id = _register(1);
        vm.prank(r1);
        ledger.attest(id, keccak256("a"), CLAIMED);
        // An outsider is not a participant.
        assertEq(ledger.checkDispute(id, outsider, r1), ledger.R_NOT_PARTICIPANT());
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_NOT_PARTICIPANT()));
        vm.prank(outsider);
        ledger.dispute(id, r1, keccak256("spam"));
        // Nobody disputes themselves.
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_SELF_DISPUTE()));
        vm.prank(r1);
        ledger.dispute(id, r1, keccak256("x"));
        // A reason is required, and twice is refused.
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_ZERO_HASH()));
        vm.prank(reg);
        ledger.dispute(id, r1, bytes32(0));
        vm.prank(reg);
        ledger.dispute(id, r1, keccak256("x"));
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_ALREADY_DISPUTED()));
        vm.prank(reg);
        ledger.dispute(id, r1, keccak256("x"));
        // Withdraw without a dispute is refused.
        vm.expectRevert(abi.encodeWithSelector(L.Refused.selector, ledger.R_NO_DISPUTE()));
        vm.prank(r2);
        ledger.withdrawDispute(id, r1);
        // Disputing an inactive attestation is refused.
        assertEq(ledger.checkDispute(id, reg, r2), ledger.R_NOT_ACTIVE());
    }

    function test_revoke_while_disputed_does_not_double_uncount() public {
        uint256 id = _register(1);
        vm.prank(r1);
        ledger.attest(id, keccak256("a"), CLAIMED);
        vm.prank(reg);
        ledger.dispute(id, r1, keccak256("x"));
        assertEq(ledger.claim(id).exactN, 0);
        vm.prank(r1);
        ledger.revoke(id);
        assertEq(ledger.claim(id).exactN, 0);
        vm.prank(reg);
        ledger.withdrawDispute(id, r1);
        assertEq(ledger.claim(id).exactN, 0);
        // A new round starts clean: old disputes do not carry over.
        vm.prank(r1);
        ledger.attest(id, keccak256("b"), CLAIMED);
        assertEq(ledger.claim(id).exactN, 1);
        assertFalse(ledger.isDisputing(id, r1, reg));
    }

    function test_not_payable_and_holds_no_funds() public {
        vm.deal(r1, 1 ether);
        vm.prank(r1);
        (bool ok,) = address(ledger).call{value: 1}("");
        assertFalse(ok);
        assertEq(address(ledger).balance, 0);
    }

    function test_attesters_pagination() public {
        uint256 id = _register(3);
        vm.prank(r1);
        ledger.attest(id, keccak256("a"), CLAIMED);
        vm.prank(r2);
        ledger.attest(id, keccak256("b"), CLAIMED);
        vm.prank(r3);
        ledger.attest(id, keccak256("c"), CLAIMED);
        assertEq(ledger.attesters(id, 1, 10).length, 2);
        assertEq(ledger.attesters(id, 5, 10).length, 0);
        assertEq(ledger.claim(id).verdict, Q.VERDICT_REPRODUCED);
    }

    // ------------------------------------------------------------------ fuzz

    function testFuzz_classify_matches_distance(int64 c, int64 r, uint64 b, uint64 t) public view {
        vm.assume(b <= t);
        uint8 k = h.classify(c, r, b, t);
        int256 d = int256(r) - int256(c);
        uint256 ad = uint256(d < 0 ? -d : d);
        if (ad <= b) assertEq(k, Q.CLASS_EXACT);
        else if (ad <= t) assertEq(k, Q.CLASS_WITHIN);
        else assertEq(k, Q.CLASS_OUTSIDE);
    }

    function testFuzz_verdict_rules(uint16 e, uint16 w, uint16 o, uint8 q) public view {
        uint8 v = h.verdict(e, w, o, q);
        uint256 agree = uint256(e) + w;
        if (q == 0 || (agree >= q && o >= q)) assertEq(v, Q.VERDICT_PENDING);
        else if (e >= q) assertEq(v, Q.VERDICT_REPRODUCED);
        else if (agree >= q) assertEq(v, Q.VERDICT_WITHIN);
        else if (o >= q) assertEq(v, Q.VERDICT_NOT_REPRODUCED);
        else assertEq(v, Q.VERDICT_PENDING);
    }

    function testFuzz_attest_then_revoke_restores_counts(int64 result, uint8 quorum) public {
        quorum = uint8(bound(quorum, 1, 16));
        uint256 id = _register(quorum);
        L.Claim memory before = ledger.claim(id);
        vm.prank(r1);
        ledger.attest(id, keccak256("f"), result);
        vm.prank(r1);
        ledger.revoke(id);
        L.Claim memory afterC = ledger.claim(id);
        assertEq(afterC.exactN, before.exactN);
        assertEq(afterC.withinN, before.withinN);
        assertEq(afterC.outsideN, before.outsideN);
        assertEq(afterC.verdict, Q.VERDICT_PENDING);
    }
}
