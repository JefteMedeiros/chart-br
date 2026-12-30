#include <cstring>
#include <string>

#include <XPLMDataAccess.h>
#include <XPLMDisplay.h>
#include <XPLMGraphics.h>
#include <XPLMMenus.h>
#include <XPLMUtilities.h>

#include "position.h"

namespace {

constexpr int kWindowWidth = 300;
constexpr int kWindowHeight = 110;
constexpr int kMargin = 16;
constexpr int kLineHeight = 22;

XPLMWindowID window = nullptr;
XPLMMenuID menu = nullptr;
int menuItem = -1;

XPLMDataRef latitudeRef = nullptr;
XPLMDataRef longitudeRef = nullptr;
XPLMDataRef headingRef = nullptr;

void drawLine(int x, int y, const std::string& text) {
    float white[] = {1.0f, 1.0f, 1.0f};
    XPLMDrawString(white, x, y, text.c_str(), nullptr, xplmFont_Proportional);
}

void drawWindow(XPLMWindowID id, void*) {
    int left, top, right, bottom;
    XPLMGetWindowGeometry(id, &left, &top, &right, &bottom);
    XPLMSetGraphicsState(0, 0, 0, 0, 1, 0, 0);

    const int x = left + kMargin;
    const int y = top - kMargin - kLineHeight / 2;
    drawLine(x, y, "Latitude: " + chart_br::formatLatitude(XPLMGetDatad(latitudeRef)));
    drawLine(x, y - kLineHeight, "Longitude: " + chart_br::formatLongitude(XPLMGetDatad(longitudeRef)));
    drawLine(x, y - 2 * kLineHeight, "Proa verdadeira: " + chart_br::formatHeading(XPLMGetDataf(headingRef)));
}

int handleClick(XPLMWindowID, int, int, XPLMMouseStatus, void*) { return 1; }
int handleWheel(XPLMWindowID, int, int, int, int, void*) { return 1; }
void handleKey(XPLMWindowID, char, XPLMKeyFlags, char, void*, int) {}
XPLMCursorStatus handleCursor(XPLMWindowID, int, int, void*) { return xplm_CursorDefault; }

void createWindow() {
    int left, top, right, bottom;
    XPLMGetScreenBoundsGlobal(&left, &top, &right, &bottom);

    XPLMCreateWindow_t params{};
    params.structSize = sizeof(params);
    params.left = left + 100;
    params.top = top - 100;
    params.right = params.left + kWindowWidth;
    params.bottom = params.top - kWindowHeight;
    params.visible = 1;
    params.drawWindowFunc = drawWindow;
    params.handleMouseClickFunc = handleClick;
    params.handleRightClickFunc = handleClick;
    params.handleMouseWheelFunc = handleWheel;
    params.handleKeyFunc = handleKey;
    params.handleCursorFunc = handleCursor;
    params.layer = xplm_WindowLayerFloatingWindows;
    params.decorateAsFloatingWindow = xplm_WindowDecorationRoundRectangle;

    window = XPLMCreateWindowEx(&params);
    XPLMSetWindowTitle(window, "Chart BR");
}

void handleMenu(void*, void*) {
    if (!window) {
        createWindow();
        return;
    }
    XPLMSetWindowIsVisible(window, !XPLMGetWindowIsVisible(window));
}

}  // namespace

PLUGIN_API int XPluginStart(char* name, char* signature, char* description) {
    std::strcpy(name, "Chart BR");
    std::strcpy(signature, "br.chartbr.xplane");
    std::strcpy(description, "Cartas aeronauticas brasileiras no X-Plane");

    latitudeRef = XPLMFindDataRef("sim/flightmodel/position/latitude");
    longitudeRef = XPLMFindDataRef("sim/flightmodel/position/longitude");
    headingRef = XPLMFindDataRef("sim/flightmodel/position/true_psi");
    if (!latitudeRef || !longitudeRef || !headingRef) {
        XPLMDebugString("[Chart BR] Position datarefs not found; plugin not loaded.\n");
        return 0;
    }

    menuItem = XPLMAppendMenuItem(XPLMFindPluginsMenu(), "Chart BR", nullptr, 0);
    menu = XPLMCreateMenu("Chart BR", XPLMFindPluginsMenu(), menuItem, handleMenu, nullptr);
    XPLMAppendMenuItem(menu, "Mostrar/ocultar janela", nullptr, 0);
    return 1;
}

PLUGIN_API void XPluginStop() {
    if (window) {
        XPLMDestroyWindow(window);
        window = nullptr;
    }
    if (menu) {
        XPLMDestroyMenu(menu);
        menu = nullptr;
        XPLMRemoveMenuItem(XPLMFindPluginsMenu(), menuItem);
    }
}

PLUGIN_API int XPluginEnable() { return 1; }
PLUGIN_API void XPluginDisable() {}
PLUGIN_API void XPluginReceiveMessage(XPLMPluginID, int, void*) {}
