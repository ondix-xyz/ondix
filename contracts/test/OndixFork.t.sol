// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {OndixEvidenceLedger as L} from "../src/OndixEvidenceLedger.sol";
import {OndixQuorumMath as Q} from "../src/OndixQuorumMath.sol";

/// Runs only against a Robinhood Chain fork:
///   forge test --match-contract Fork --fork-url <rpc> --evm-version cancun
/// Deploys the ledger on the fork and walks the reference claim (UCI Sonar, 1-nearest-neighbour, 82.7 %) through two
/// attestations, a dispute and its withdrawal, using real chain time and block numbers.
contract OndixForkTest is Test {
    address constant MULTICALL3 = 0xcA11bde05977b3631167028862bE2a173976CA11;

    function setUp() public {
        vm.skip(block.chainid != 4663);
    }

    function test_fork_full_claim_flow_on_robinhood_chain() public {
        assertGt(MULTICALL3.code.length, 0, "Multicall3 present on the fork");
        L ledger = new L();
        address reg = makeAddr("registrant");
        address a = makeAddr("rerunner-a");
        address b = makeAddr("rerunner-b");
        vm.prank(reg);
        uint256 id = ledger.registerClaim(
            L.ClaimInit(keccak256("sonar-1nn"), keccak256("doi:10.1016/0893-6080(88)90023-8"), bytes32("accuracy %"), 82_700_000, 50_000, 2_000_000, 2)
        );
        vm.prank(a);
        ledger.attest(id, keccak256("loo report"), 82_692_307);
        vm.prank(b);
        ledger.attest(id, keccak256("13-fold report"), 82_596_153);
        assertEq(ledger.claim(id).verdict, Q.VERDICT_WITHIN);
        assertEq(ledger.claim(id).registeredAt, uint64(block.timestamp));
        vm.prank(reg);
        ledger.dispute(id, b, keccak256("split differs from the paper"));
        assertEq(ledger.claim(id).verdict, Q.VERDICT_PENDING);
        vm.prank(reg);
        ledger.withdrawDispute(id, b);
        assertEq(ledger.claim(id).verdict, Q.VERDICT_WITHIN);
        assertEq(address(ledger).balance, 0);
    }
}
