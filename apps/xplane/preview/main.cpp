#include <algorithm>
#include <chrono>
#include <cmath>
#include <iostream>
#include <string>

#include <RmlUi/Core.h>
#include <RmlUi_Backend.h>

#include "georeference.h"
#include "png_element.h"
#include "position.h"
#include "sample_chart.h"
#include "simulated_flight.h"

namespace {

constexpr int kWindowWidth = 600;
constexpr int kWindowHeight = 860;

struct PanelData {
    Rml::String latitude;
    Rml::String longitude;
    Rml::String heading;
};

bool loadFonts() {
    for (const char* font : {"Inter-Medium", "Inter-SemiBold", "JetBrainsMono-SemiBold", "BarlowCondensed-SemiBold"}) {
        if (!Rml::LoadFontFace("assets/fonts/" + std::string(font) + ".ttf")) {
            return false;
        }
    }
    return true;
}

void setPixels(Rml::Element* element, Rml::PropertyId property, double pixels) {
    element->SetProperty(property, Rml::Property(static_cast<float>(pixels), Rml::Unit::PX));
}

// Fits the page inside the stage and returns the pixels per PDF point.
double fitPage(Rml::Element* stage, Rml::Element* page) {
    const Rml::Vector2f available = stage->GetBox().GetSize();
    const double scale = std::min(available.x / chart_br::sample::kPageWidth, available.y / chart_br::sample::kPageHeight);
    const double width = std::round(scale * chart_br::sample::kPageWidth);
    if (page->GetBox().GetSize().x != static_cast<float>(width)) {
        setPixels(page, Rml::PropertyId::Width, width);
        setPixels(page, Rml::PropertyId::Height, std::round(scale * chart_br::sample::kPageHeight));
    }
    return scale;
}

void placeAircraft(Rml::Element* aircraft, const chart_br::Georeference& chart,
                   const chart_br::AircraftPosition& position, double scale) {
    const chart_br::PagePoint point = chart.project(position.latitude, position.longitude);
    const double angle = chart.pageAngle(position.latitude, position.longitude, position.trueHeading);
    // Layout offsets snap to whole pixels, which makes slow movement jitter; transforms do not.
    aircraft->SetProperty("transform", "translate(" + std::to_string(point.x * scale) + "px, " +
                                           std::to_string(point.y * scale) + "px) rotate(" + std::to_string(angle) +
                                           "deg)");
}

bool runPreview() {
    Rml::Context* context = Rml::CreateContext("preview", {kWindowWidth, kWindowHeight});
    if (!context || !loadFonts()) {
        return false;
    }

    chart_br::registerPngElement();

    PanelData data;
    Rml::DataModelConstructor constructor = context->CreateDataModel("aircraft");
    constructor.Bind("latitude", &data.latitude);
    constructor.Bind("longitude", &data.longitude);
    constructor.Bind("heading", &data.heading);
    Rml::DataModelHandle model = constructor.GetModelHandle();

    Rml::ElementDocument* document = context->LoadDocument("assets/ui/chart.rml");
    if (!document) {
        return false;
    }
    document->Show();

    Rml::Element* stage = document->GetElementById("stage");
    Rml::Element* page = document->GetElementById("page");
    Rml::Element* aircraft = document->GetElementById("aircraft");
    const chart_br::Georeference chart(chart_br::sample::kControlPoints);

    const auto start = std::chrono::steady_clock::now();
    while (Backend::ProcessEvents(context)) {
        const std::chrono::duration<double> elapsed = std::chrono::steady_clock::now() - start;
        const chart_br::AircraftPosition position = chart_br::simulatedPosition(elapsed.count());
        data.latitude = chart_br::formatLatitude(position.latitude);
        data.longitude = chart_br::formatLongitude(position.longitude);
        data.heading = chart_br::formatHeading(position.trueHeading);
        model.DirtyAllVariables();

        context->Update();
        placeAircraft(aircraft, chart, position, fitPage(stage, page));
        context->Update();

        Backend::BeginFrame();
        context->Render();
        Backend::PresentFrame();
    }
    return true;
}

}  // namespace

int main() {
    if (!Backend::Initialize("Chart BR", kWindowWidth, kWindowHeight, true)) {
        std::cerr << "Could not open the preview window.\n";
        return 1;
    }
    Rml::SetSystemInterface(Backend::GetSystemInterface());
    Rml::SetRenderInterface(Backend::GetRenderInterface());

    const bool succeeded = Rml::Initialise() && runPreview();
    if (!succeeded) {
        std::cerr << "Could not load the preview interface.\n";
    }

    Rml::Shutdown();
    Backend::Shutdown();
    return succeeded ? 0 : 1;
}
