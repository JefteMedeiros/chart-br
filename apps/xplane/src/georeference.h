#pragma once

#include <array>

namespace chart_br {

// Page positions are in PDF points, measured from the top-left corner.
struct PagePoint {
    double x;
    double y;
};

struct ControlPoint {
    double latitude;
    double longitude;
    PagePoint page;
};

class Georeference {
public:
    explicit Georeference(const std::array<ControlPoint, 4>& points);

    PagePoint project(double latitude, double longitude) const;

    // Clockwise angle from the top of the page, for charts not drawn north-up.
    double pageAngle(double latitude, double longitude, double trueHeading) const;

private:
    struct Axis {
        double origin;
        double perEast;
        double perNorth;
    };

    double originEast_ = 0.0;
    double originNorth_ = 0.0;
    Axis x_{};
    Axis y_{};
};

}  // namespace chart_br
