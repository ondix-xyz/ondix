// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

/// @title OndixQuorumMath
/// @notice Pure rules behind every Ondix verdict, kept apart so they can be fuzzed alone.
///
/// Values are the claim's metric scaled by 1e6 (82.7 % accuracy = 82_700_000 when the metric is "percent", or 827_000 when it
/// is a fraction). A rerun result is classed against the claimed value:
///   Exact    |result - claimed| <= exactBand   (the claim's own rounding: 82.7 means 82.65 .. 82.75)
///   Within   |result - claimed| <= tolerance   (the margin the registrant fixed before any rerun)
///   Outside  anything further away
/// A verdict needs `quorum` counted attestations that agree:
///   Reproduced       exact >= quorum
///   WithinTolerance  exact + within >= quorum
///   NotReproduced    outside >= quorum
///   Pending          neither side has a quorum, or BOTH sides have one (contested)
library OndixQuorumMath {
    uint8 internal constant CLASS_NONE = 0;
    uint8 internal constant CLASS_EXACT = 1;
    uint8 internal constant CLASS_WITHIN = 2;
    uint8 internal constant CLASS_OUTSIDE = 3;

    uint8 internal constant VERDICT_PENDING = 0;
    uint8 internal constant VERDICT_REPRODUCED = 1;
    uint8 internal constant VERDICT_WITHIN = 2;
    uint8 internal constant VERDICT_NOT_REPRODUCED = 3;

    /// @dev Absolute difference of two int64 values, computed in int256 so it never overflows.
    function distance(int64 a, int64 b) internal pure returns (uint256) {
        int256 d = int256(a) - int256(b);
        return uint256(d < 0 ? -d : d);
    }

    function classify(int64 claimed, int64 result, uint64 exactBand, uint64 tolerance) internal pure returns (uint8) {
        uint256 d = distance(result, claimed);
        if (d <= exactBand) return CLASS_EXACT;
        if (d <= tolerance) return CLASS_WITHIN;
        return CLASS_OUTSIDE;
    }

    function contested(uint256 exactN, uint256 withinN, uint256 outsideN, uint256 quorum) internal pure returns (bool) {
        return quorum > 0 && exactN + withinN >= quorum && outsideN >= quorum;
    }

    function verdict(uint256 exactN, uint256 withinN, uint256 outsideN, uint256 quorum) internal pure returns (uint8) {
        if (quorum == 0) return VERDICT_PENDING;
        if (contested(exactN, withinN, outsideN, quorum)) return VERDICT_PENDING;
        if (exactN >= quorum) return VERDICT_REPRODUCED;
        if (exactN + withinN >= quorum) return VERDICT_WITHIN;
        if (outsideN >= quorum) return VERDICT_NOT_REPRODUCED;
        return VERDICT_PENDING;
    }
}
