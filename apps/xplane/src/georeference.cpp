#include "georeference.h"

#include <cmath>

namespace chart_br {
namespace {

constexpr double kPi = 3.14159265358979323846;

double radians(double degrees) { return degrees * kPi / 180.0; }

double mercatorEast(double longitude) { return radians(longitude); }

double mercatorNorth(double latitude) { return std::log(std::tan(kPi / 4.0 + radians(latitude) / 2.0)); }

}  // namespace

Georeference::Georeference(const std::array<ControlPoint, 4>& points) {
    const double count = static_cast<double>(points.size());
    for (const ControlPoint& point : points) {
        originEast_ += mercatorEast(point.longitude) / count;
        originNorth_ += mercatorNorth(point.latitude) / count;
        x_.origin += point.page.x / count;
        y_.origin += point.page.y / count;
    }

    // Least-squares affine fit around the centroid of the control points.
    double eastEast = 0.0, eastNorth = 0.0, northNorth = 0.0;
    double eastX = 0.0, northX = 0.0, eastY = 0.0, northY = 0.0;
    for (const ControlPoint& point : points) {
        const double east = mercatorEast(point.longitude) - originEast_;
        const double north = mercatorNorth(point.latitude) - originNorth_;
        const double x = point.page.x - x_.origin;
        const double y = point.page.y - y_.origin;
        eastEast += east * east;
        eastNorth += east * north;
        northNorth += north * north;
        eastX += east * x;
        northX += north * x;
        eastY += east * y;
        northY += north * y;
    }

    const double determinant = eastEast * northNorth - eastNorth * eastNorth;
    x_.perEast = (eastX * northNorth - northX * eastNorth) / determinant;
    x_.perNorth = (northX * eastEast - eastX * eastNorth) / determinant;
    y_.perEast = (eastY * northNorth - northY * eastNorth) / determinant;
    y_.perNorth = (northY * eastEast - eastY * eastNorth) / determinant;
}

PagePoint Georeference::project(double latitude, double longitude) const {
    const double east = mercatorEast(longitude) - originEast_;
    const double north = mercatorNorth(latitude) - originNorth_;
    return {
        x_.origin + x_.perEast * east + x_.perNorth * north,
        y_.origin + y_.perEast * east + y_.perNorth * north,
    };
}

double Georeference::pageAngle(double latitude, double longitude, double trueHeading) const {
    constexpr double kStepDegrees = 0.001;
    const double heading = radians(trueHeading);
    const PagePoint from = project(latitude, longitude);
    const PagePoint to = project(latitude + kStepDegrees * std::cos(heading),
                                 longitude + kStepDegrees * std::sin(heading) / std::cos(radians(latitude)));
    const double angle = std::atan2(to.x - from.x, from.y - to.y) * 180.0 / kPi;
    return angle < 0.0 ? angle + 360.0 : angle;
}

}  // namespace chart_br
