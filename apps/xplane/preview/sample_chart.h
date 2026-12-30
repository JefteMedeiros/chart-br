#pragma once

#include <array>

#include "georeference.h"

namespace chart_br::sample {

// SBGR ADC, page 1, AIRAC 2605A1. Control points come from the PDF's /VP /Measure
// dictionary: /GPTS for coordinates, /LPTS (10% and 90% of the page) for positions.
inline constexpr double kPageWidth = 413.858;
inline constexpr double kPageHeight = 623.622;

inline constexpr std::array<ControlPoint, 4> kControlPoints{{
    {-23.4477, -46.4404, {0.1 * kPageWidth, 0.9 * kPageHeight}},
    {-23.4117, -46.4400, {0.9 * kPageWidth, 0.9 * kPageHeight}},
    {-23.4112, -46.4989, {0.9 * kPageWidth, 0.1 * kPageHeight}},
    {-23.4472, -46.4993, {0.1 * kPageWidth, 0.1 * kPageHeight}},
}};

}  // namespace chart_br::sample
