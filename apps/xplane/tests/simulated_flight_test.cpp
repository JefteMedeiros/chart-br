#include "simulated_flight.h"

#include "expect.h"
#include "georeference.h"
#include "sample_chart.h"

int main() {
    using namespace chart_br;

    const AircraftPosition start = simulatedPosition(0.0);
    expectNear(start.latitude, -23.4338, 1e-4, "starts on runway 10L");
    expectNear(start.trueHeading, 73.58, 1e-9, "heads east");

    const Georeference chart(sample::kControlPoints);
    AircraftPosition previous = start;
    for (double seconds = 0.1; seconds < 300.0; seconds += 0.1) {
        const AircraftPosition current = simulatedPosition(seconds);
        const double turn = std::remainder(current.trueHeading - previous.trueHeading, 360.0);
        expectNear(current.latitude, previous.latitude, 1e-4, "continuous latitude");
        expectNear(current.longitude, previous.longitude, 1e-4, "continuous longitude");
        expectNear(turn, 0.0, 2.0, "continuous heading");

        const PagePoint page = chart.project(current.latitude, current.longitude);
        expectNear(page.x, sample::kPageWidth / 2.0, sample::kPageWidth / 2.0, "stays on the page horizontally");
        expectNear(page.y, sample::kPageHeight / 2.0, sample::kPageHeight / 2.0, "stays on the page vertically");
        previous = current;
    }

    return failures == 0 ? 0 : 1;
}
