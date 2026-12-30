#pragma once

#include <cmath>
#include <iostream>

inline int failures = 0;

template <typename T>
void expectEqual(const T& actual, const T& expected, const char* what) {
    if (!(actual == expected)) {
        std::cerr << what << ": expected " << expected << ", got " << actual << "\n";
        ++failures;
    }
}

inline void expectNear(double actual, double expected, double tolerance, const char* what) {
    if (!(std::fabs(actual - expected) <= tolerance)) {
        std::cerr << what << ": expected " << expected << ", got " << actual << "\n";
        ++failures;
    }
}
