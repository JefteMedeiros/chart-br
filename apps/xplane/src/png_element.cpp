#include "png_element.h"

#include <cmath>
#include <utility>

#include <RmlUi/Core.h>
#include <RmlUi/Core/CallbackTexture.h>
#include <RmlUi/Core/Geometry.h>
#include <RmlUi/Core/Mesh.h>
#include <RmlUi/Core/MeshUtilities.h>
#include <RmlUi/Core/RenderManager.h>

#define STB_IMAGE_IMPLEMENTATION
#define STBI_ONLY_PNG
#define STBI_NO_STDIO
#include <stb_image.h>

#include "image_scaling.h"

namespace chart_br {
namespace {

Image decodePng(const Rml::String& path) {
    Rml::String file;
    if (!Rml::GetFileInterface()->LoadFile(path, file)) {
        Rml::Log::Message(Rml::Log::LT_ERROR, "Could not read image '%s'.", path.c_str());
        return {};
    }

    Image image;
    stbi_uc* pixels = stbi_load_from_memory(reinterpret_cast<const stbi_uc*>(file.data()), static_cast<int>(file.size()),
                                            &image.width, &image.height, nullptr, 4);
    if (!pixels) {
        Rml::Log::Message(Rml::Log::LT_ERROR, "Could not decode image '%s'.", path.c_str());
        return {};
    }

    image.rgba.assign(pixels, pixels + static_cast<std::size_t>(image.width) * image.height * 4);
    stbi_image_free(pixels);
    for (std::size_t i = 0; i < image.rgba.size(); i += 4) {
        for (std::size_t channel = 0; channel < 3; ++channel) {
            image.rgba[i + channel] = static_cast<unsigned char>(image.rgba[i + channel] * image.rgba[i + 3] / 255);
        }
    }
    return image;
}

class PngElement final : public Rml::Element {
public:
    explicit PngElement(const Rml::String& tag) : Rml::Element(tag) {}

protected:
    void OnAttributeChange(const Rml::ElementAttributes& changed) override {
        Rml::Element::OnAttributeChange(changed);
        if (changed.find("src") != changed.end()) {
            source_ = decodePng(GetAttribute<Rml::String>("src", ""));
            dirty_ = true;
        }
    }

    void OnResize() override { dirty_ = true; }

    void OnRender() override {
        if (dirty_) {
            rebuild();
        }
        if (geometry_) {
            geometry_.Render(GetAbsoluteOffset(Rml::BoxArea::Content), texture_);
        }
    }

private:
    void rebuild() {
        dirty_ = false;
        geometry_ = {};
        texture_ = {};

        const Rml::Vector2f size = GetBox().GetSize();
        if (source_.rgba.empty() || size.x < 1.0f || size.y < 1.0f) {
            return;
        }

        Rml::RenderManager* renderer = GetRenderManager();
        texture_ = renderer->MakeCallbackTexture(
            [image = shrink(source_, static_cast<int>(std::lround(size.x)), static_cast<int>(std::lround(size.y)))](
                const Rml::CallbackTextureInterface& texture) {
                return texture.GenerateTexture({image.rgba.data(), image.rgba.size()}, {image.width, image.height});
            });

        Rml::Mesh mesh;
        Rml::MeshUtilities::GenerateQuad(mesh, {0.0f, 0.0f}, size, {255, 255, 255, 255}, {0.0f, 0.0f}, {1.0f, 1.0f});
        geometry_ = renderer->MakeGeometry(std::move(mesh));
    }

    Image source_;
    bool dirty_ = false;
    Rml::Geometry geometry_;
    Rml::CallbackTexture texture_;
};

}  // namespace

void registerPngElement() {
    static Rml::ElementInstancerGeneric<PngElement> instancer;
    Rml::Factory::RegisterElementInstancer("png", &instancer);
}

}  // namespace chart_br
