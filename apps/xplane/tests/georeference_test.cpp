#include "georeference.h"

#include "expect.h"
#include "sample_chart.h"

int main() {
    using namespace chart_br;
    const Georeference chart(sample::kControlPoints);

    for (const ControlPoint& point : sample::kControlPoints) {
        const PagePoint projected = chart.project(point.latitude, point.longitude);
        expectNear(projected.x, point.page.x, 0.1, "control point x");
        expectNear(projected.y, point.page.y, 0.1, "control point y");
    }

    // Thresholds from OurAirports against where the runways are drawn on the page.
    const PagePoint threshold10R = chart.project(-23.438801, -46.487);
    expectNear(threshold10R.x, 119.9, 1.5, "10R x");
    expectNear(threshold10R.y, 165.6, 1.5, "10R y");
    const PagePoint threshold28R = chart.project(-23.425043, -46.449203);
    expectNear(threshold28R.x, 249.0, 1.5, "28R x");
    expectNear(threshold28R.y, 484.9, 1.5, "28R y");

    // This chart is drawn with north pointing to the right of the page.
    expectNear(chart.pageAngle(-23.43, -46.47, 0.0), 90.0, 1.0, "north");
    expectNear(chart.pageAngle(-23.43, -46.47, 73.58), 163.1, 0.5, "runway 10L");
    expectNear(chart.pageAngle(-23.43, -46.47, 90.0), 180.0, 1.0, "east");

    return failures == 0 ? 0 : 1;
}
