cmake_minimum_required(VERSION 3.24)

if(NOT CMAKE_OSX_ARCHITECTURES)
  set(CMAKE_OSX_ARCHITECTURES "arm64;x86_64" CACHE STRING "")
endif()
if(NOT CMAKE_OSX_DEPLOYMENT_TARGET)
  set(CMAKE_OSX_DEPLOYMENT_TARGET "11.0" CACHE STRING "")
endif()

project(chart_br_xplane LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

include(FetchContent)
FetchContent_Declare(xplane_sdk
  URL https://developer.x-plane.com/wp-content/plugins/code-sample-generation/sdk_zip_files/XPSDK430.zip
  URL_HASH SHA256=b9875ab27b593927b4f9b3e0ddfffe7401ee5dce6d86b50aea0da65f70ff7816
)
FetchContent_MakeAvailable(xplane_sdk)

add_library(chart_br_plugin MODULE src/plugin.cpp src/position.cpp)
target_include_directories(chart_br_plugin SYSTEM PRIVATE "${xplane_sdk_SOURCE_DIR}/CHeaders/XPLM")
# API 3.0.1 is the newest level shared by X-Plane 11 and 12.
target_compile_definitions(chart_br_plugin PRIVATE XPLM200=1 XPLM210=1 XPLM300=1 XPLM301=1)

if(APPLE)
  set(plugin_platform mac_x64)
  target_compile_definitions(chart_br_plugin PRIVATE APL=1 IBM=0 LIN=0)
  target_link_libraries(chart_br_plugin PRIVATE "${xplane_sdk_SOURCE_DIR}/Libraries/Mac/XPLM.framework")
elseif(WIN32)
  set(plugin_platform win_x64)
  target_compile_definitions(chart_br_plugin PRIVATE APL=0 IBM=1 LIN=0)
  target_link_libraries(chart_br_plugin PRIVATE "${xplane_sdk_SOURCE_DIR}/Libraries/Win/XPLM_64.lib")
else()
  set(plugin_platform lin_x64)
  target_compile_definitions(chart_br_plugin PRIVATE APL=0 IBM=0 LIN=1)
endif()

if(MSVC)
  target_compile_options(chart_br_plugin PRIVATE /W4)
else()
  target_compile_options(chart_br_plugin PRIVATE -Wall -Wextra -fvisibility=hidden)
endif()

# X-Plane loads plugins from <plugin folder>/<platform>/<plugin folder>.xpl
set_target_properties(chart_br_plugin PROPERTIES
  PREFIX ""
  OUTPUT_NAME ChartBR
  SUFFIX ".xpl"
  LIBRARY_OUTPUT_DIRECTORY "${CMAKE_SOURCE_DIR}/dist/ChartBR/${plugin_platform}$<0:>"
)

enable_testing()
function(chart_br_test name)
  add_executable(${name}_test tests/${name}_test.cpp ${ARGN})
  target_include_directories(${name}_test PRIVATE src preview)
  add_test(NAME ${name} COMMAND ${name}_test)
endfunction()

chart_br_test(position src/position.cpp)
chart_br_test(georeference src/georeference.cpp)
chart_br_test(image_scaling src/image_scaling.cpp)
chart_br_test(simulated_flight preview/simulated_flight.cpp src/georeference.cpp)

option(CHART_BR_PREVIEW "Build the standalone macOS preview window" ${APPLE})
if(CHART_BR_PREVIEW)
  add_subdirectory(preview)
endif()
