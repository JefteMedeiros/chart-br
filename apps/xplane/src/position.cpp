#include "position.h"

#include <cmath>
#include <cstdio>

namespace chart_br {
namespace {

std::string formatCoordinate(double degrees, char positive, char negative) {
    char buffer[32];
    std::snprintf(buffer, sizeof(buffer), "%.5f %c", std::fabs(degrees), degrees < 0 ? negative : positive);
    return buffer;
}

}  // namespace

std::string formatLatitude(double degrees) { return formatCoordinate(degrees, 'N', 'S'); }

std::string formatLongitude(double degrees) { return formatCoordinate(degrees, 'E', 'W'); }

std::string formatHeading(double degrees) {
    // Aviation convention: north is 360, never 000.
    int heading = static_cast<int>(std::lround(degrees)) % 360;
    if (heading <= 0) {
        heading += 360;
    }
    char buffer[16];
    std::snprintf(buffer, sizeof(buffer), "%03d", heading);
    return buffer;
}

}  // namespace chart_br
