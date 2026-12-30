#pragma once

namespace chart_br {

struct AircraftPosition {
    double latitude;
    double longitude;
    double trueHeading;
};

// Endless loop over the SBGR runways: east along 10L, back west along 28L.
AircraftPosition simulatedPosition(double elapsedSeconds);

}  // namespace chart_br
