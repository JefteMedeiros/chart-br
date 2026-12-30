#pragma once

#include <vector>

namespace chart_br {

struct Image {
    int width = 0;
    int height = 0;
    std::vector<unsigned char> rgba;  // Premultiplied alpha.
};

// Averages every covered source pixel, so thin chart lines survive the reduction.
// Never enlarges: each target dimension is capped at the source dimension.
Image shrink(const Image& source, int targetWidth, int targetHeight);

}  // namespace chart_br
