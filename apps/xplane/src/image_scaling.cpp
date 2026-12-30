#include "image_scaling.h"

#include <algorithm>
#include <cmath>
#include <cstddef>

namespace chart_br {
namespace {

constexpr int kChannels = 4;

// Resamples one axis. Lines are `lineStride` apart and pixels in a line `pixelStride` apart.
std::vector<float> shrinkAxis(const std::vector<float>& source, int sourceLength, int targetLength, int lines,
                              std::size_t sourceLineStride, std::size_t targetLineStride,
                              std::size_t sourcePixelStride, std::size_t targetPixelStride) {
    std::vector<float> target(static_cast<std::size_t>(targetLength) * lines * kChannels, 0.0f);
    const double ratio = static_cast<double>(sourceLength) / targetLength;
    for (int i = 0; i < targetLength; ++i) {
        const double begin = i * ratio;
        const double end = std::min<double>((i + 1) * ratio, sourceLength);
        for (int j = static_cast<int>(begin); j < sourceLength && j < end; ++j) {
            const float weight = static_cast<float>((std::min(end, j + 1.0) - std::max<double>(begin, j)) / ratio);
            for (int line = 0; line < lines; ++line) {
                const float* from = &source[line * sourceLineStride + j * sourcePixelStride];
                float* to = &target[line * targetLineStride + i * targetPixelStride];
                for (int channel = 0; channel < kChannels; ++channel) {
                    to[channel] += from[channel] * weight;
                }
            }
        }
    }
    return target;
}

}  // namespace

Image shrink(const Image& source, int targetWidth, int targetHeight) {
    const int width = std::clamp(targetWidth, 1, source.width);
    const int height = std::clamp(targetHeight, 1, source.height);
    if (width == source.width && height == source.height) {
        return source;
    }

    const std::size_t sourceRow = static_cast<std::size_t>(source.width) * kChannels;
    const std::size_t targetRow = static_cast<std::size_t>(width) * kChannels;
    const std::vector<float> pixels(source.rgba.begin(), source.rgba.end());
    const std::vector<float> narrowed =
        shrinkAxis(pixels, source.width, width, source.height, sourceRow, targetRow, kChannels, kChannels);
    const std::vector<float> shrunk =
        shrinkAxis(narrowed, source.height, height, width, kChannels, kChannels, targetRow, targetRow);

    Image result{width, height, std::vector<unsigned char>(shrunk.size())};
    std::transform(shrunk.begin(), shrunk.end(), result.rgba.begin(), [](float value) {
        return static_cast<unsigned char>(std::clamp(std::lround(value), 0L, 255L));
    });
    return result;
}

}  // namespace chart_br
