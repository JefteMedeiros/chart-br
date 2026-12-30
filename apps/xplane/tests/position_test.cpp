#include "position.h"

#include <string>

#include "expect.h"

int main() {
    using namespace chart_br;
    using std::string;

    expectEqual(formatLatitude(-23.435556), string("23.43556 S"), "southern latitude");
    expectEqual(formatLatitude(2.841389), string("2.84139 N"), "northern latitude");
    expectEqual(formatLongitude(-46.473056), string("46.47306 W"), "western longitude");
    expectEqual(formatLongitude(8.5), string("8.50000 E"), "eastern longitude");

    expectEqual(formatHeading(95.4), string("095"), "padded heading");
    expectEqual(formatHeading(0.0), string("360"), "north");
    expectEqual(formatHeading(359.7), string("360"), "rounding up to north");
    expectEqual(formatHeading(-10.0), string("350"), "negative heading");

    return failures == 0 ? 0 : 1;
}
