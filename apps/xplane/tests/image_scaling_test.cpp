#include "image_scaling.h"

#include "expect.h"

int main() {
    using chart_br::Image;
    using chart_br::shrink;

    const Image checker{2, 2, {0, 0, 0, 255, 200, 100, 40, 255, 200, 100, 40, 255, 0, 0, 0, 255}};
    const Image average = shrink(checker, 1, 1);
    expectEqual(average.width, 1, "average width");
    expectEqual(average.height, 1, "average height");
    expectEqual<int>(average.rgba[0], 100, "average red");
    expectEqual<int>(average.rgba[1], 50, "average green");
    expectEqual<int>(average.rgba[3], 255, "average alpha");

    const Image row{3, 1, {0, 0, 0, 255, 90, 90, 90, 255, 255, 255, 255, 255}};
    const Image uneven = shrink(row, 2, 1);
    expectEqual<int>(uneven.rgba[0], 30, "left pixel shares a third of the middle");
    expectEqual<int>(uneven.rgba[4], 200, "right pixel shares a third of the middle");

    const Image capped = shrink(checker, 10, 1);
    expectEqual(capped.width, 2, "never enlarges");
    expectEqual(capped.height, 1, "shrinks the other axis");

    return failures == 0 ? 0 : 1;
}
