set(BUILD_SHARED_LIBS OFF)

set(GLFW_BUILD_DOCS OFF)
set(GLFW_BUILD_EXAMPLES OFF)
set(GLFW_BUILD_TESTS OFF)
set(GLFW_INSTALL OFF)
set(CMAKE_POLICY_DEFAULT_CMP0077 NEW)

set(FT_DISABLE_BROTLI ON)
set(FT_DISABLE_BZIP2 ON)
set(FT_DISABLE_HARFBUZZ ON)
set(FT_DISABLE_PNG ON)
set(FT_DISABLE_ZLIB ON)

FetchContent_Declare(glfw
  GIT_REPOSITORY https://github.com/glfw/glfw.git
  GIT_TAG 3.4
  GIT_SHALLOW TRUE
  SYSTEM
)
FetchContent_Declare(Freetype
  GIT_REPOSITORY https://github.com/freetype/freetype.git
  GIT_TAG VER-2-14-3
  GIT_SHALLOW TRUE
  SYSTEM
  OVERRIDE_FIND_PACKAGE
)
FetchContent_Declare(RmlUi
  GIT_REPOSITORY https://github.com/mikke89/RmlUi.git
  GIT_TAG 6.3
  GIT_SHALLOW TRUE
  SYSTEM
)
FetchContent_MakeAvailable(glfw Freetype)
if(NOT TARGET Freetype::Freetype)
  add_library(Freetype::Freetype ALIAS freetype)
endif()
FetchContent_Declare(stb
  URL https://github.com/nothings/stb/archive/21866938dc8288aec83f31bb02e655a0d3847cd7.tar.gz
  URL_HASH SHA256=53acae7521c3456309e5ca44a738819040e2c458b1a8e808d2950abbea5e146c
)
FetchContent_MakeAvailable(RmlUi stb)

find_package(OpenGL REQUIRED)

file(GLOB_RECURSE preview_assets CONFIGURE_DEPENDS "${CMAKE_SOURCE_DIR}/assets/*")
foreach(asset IN LISTS preview_assets)
  file(RELATIVE_PATH asset_path "${CMAKE_SOURCE_DIR}" "${asset}")
  get_filename_component(asset_directory "${asset_path}" DIRECTORY)
  set_source_files_properties("${asset}" PROPERTIES MACOSX_PACKAGE_LOCATION "Resources/${asset_directory}")
endforeach()

add_executable(chart_br_preview MACOSX_BUNDLE
  main.cpp
  simulated_flight.cpp
  "${CMAKE_SOURCE_DIR}/src/georeference.cpp"
  "${CMAKE_SOURCE_DIR}/src/image_scaling.cpp"
  "${CMAKE_SOURCE_DIR}/src/png_element.cpp"
  "${CMAKE_SOURCE_DIR}/src/position.cpp"
  "${rmlui_SOURCE_DIR}/Backends/RmlUi_Backend_GLFW_GL3.cpp"
  "${rmlui_SOURCE_DIR}/Backends/RmlUi_Platform_GLFW.cpp"
  "${rmlui_SOURCE_DIR}/Backends/RmlUi_Renderer_GL3.cpp"
  ${preview_assets}
)
target_include_directories(chart_br_preview PRIVATE "${CMAKE_SOURCE_DIR}/src")
target_include_directories(chart_br_preview SYSTEM PRIVATE "${rmlui_SOURCE_DIR}/Backends" "${stb_SOURCE_DIR}")
target_link_libraries(chart_br_preview PRIVATE RmlUi::RmlUi glfw OpenGL::GL)
set_target_properties(chart_br_preview PROPERTIES
  OUTPUT_NAME "Chart BR Preview"
  MACOSX_BUNDLE_BUNDLE_NAME "Chart BR Preview"
  MACOSX_BUNDLE_GUI_IDENTIFIER "br.chartbr.preview"
  RUNTIME_OUTPUT_DIRECTORY "${CMAKE_SOURCE_DIR}/dist$<0:>"
)
