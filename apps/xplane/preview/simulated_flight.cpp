#include "simulated_flight.h"

#include <cmath>

namespace chart_br {
namespace {

constexpr double kPi = 3.14159265358979323846;
constexpr double kMetersPerDegree = 111195.08;

constexpr double kThreshold10LLatitude = -23.434059;
constexpr double kThreshold10LLongitude = -46.482548;
constexpr double kRunwayHeading = 73.58;
constexpr double kRunwaySeparation = 377.2;

constexpr double kLegStart = 100.0;
constexpr double kLegLength = 2200.0;
constexpr double kTurnRadius = kRunwaySeparation / 2.0;
constexpr double kTurnLength = kPi * kTurnRadius;
constexpr double kLapLength = 2.0 * (kLegLength + kTurnLength);
constexpr double kSpeed = 45.0;

// `along` runs from threshold 10L towards 28R; `right` runs towards runway 10R/28L.
AircraftPosition fromRunway(double along, double right, double headingOffset) {
    const double heading = kRunwayHeading * kPi / 180.0;
    const double north = along * std::cos(heading) - right * std::sin(heading);
    const double east = along * std::sin(heading) + right * std::cos(heading);
    return {
        kThreshold10LLatitude + north / kMetersPerDegree,
        kThreshold10LLongitude + east / (kMetersPerDegree * std::cos(kThreshold10LLatitude * kPi / 180.0)),
        std::fmod(kRunwayHeading + headingOffset, 360.0),
    };
}

}  // namespace

AircraftPosition simulatedPosition(double elapsedSeconds) {
    double distance = std::fmod(elapsedSeconds * kSpeed, kLapLength);

    if (distance < kLegLength) {
        return fromRunway(kLegStart + distance, 0.0, 0.0);
    }
    distance -= kLegLength;
    if (distance < kTurnLength) {
        const double turn = distance / kTurnRadius;
        return fromRunway(kLegStart + kLegLength + kTurnRadius * std::sin(turn),
                          kTurnRadius * (1.0 - std::cos(turn)), turn * 180.0 / kPi);
    }
    distance -= kTurnLength;
    if (distance < kLegLength) {
        return fromRunway(kLegStart + kLegLength - distance, kRunwaySeparation, 180.0);
    }
    const double turn = (distance - kLegLength) / kTurnRadius;
    return fromRunway(kLegStart - kTurnRadius * std::sin(turn), kTurnRadius * (1.0 + std::cos(turn)),
                      180.0 + turn * 180.0 / kPi);
}

}  // namespace chart_br
