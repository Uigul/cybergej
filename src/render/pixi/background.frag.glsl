#version 300 es
precision highp float;

in vec2 vField;
out vec4 finalColor;

const int WAVES = 6;
const vec2 FIELD = vec2(1600.0, 1000.0);
const float SPACING = 40.0;
const vec3 BASE = vec3(0.027, 0.039, 0.102);
const vec3 LEFT = vec3(0.161, 0.906, 1.0);
const vec3 RIGHT = vec3(1.0, 0.239, 0.733);

uniform float uTime;
uniform vec4 uPuck;              // xy: położenie, z: jasność
uniform vec4 uPuckColor;
uniform vec4 uWaves[WAVES];      // xy: środek, z: wiek w sekundach, w: siła
uniform vec4 uWaveColors[WAVES];

void main() {
  vec2 point = vField;
  vec3 light = vec3(0.0);

  // Fale uderzeniowe: rosnący pierścień rozpycha siatkę i ją rozświetla.
  for (int i = 0; i < WAVES; i++) {
    float strength = uWaves[i].w;
    if (strength <= 0.0) continue;
    vec2 away = vField - uWaves[i].xy;
    float dist = length(away) + 0.001;
    float age = uWaves[i].z;
    float ring = exp(-pow((dist - age * 1100.0) / (50.0 + 60.0 * strength), 2.0));
    ring *= strength * exp(-age * 2.6);
    point -= away / dist * ring * 46.0;
    light += uWaveColors[i].rgb * ring;
  }

  // Krążek odpycha pobliskie punkty siatki.
  vec2 fromPuck = vField - uPuck.xy;
  float puckDistance = length(fromPuck) + 0.001;
  float puckGlow = exp(-puckDistance / 170.0) * uPuck.z;
  point -= fromPuck / puckDistance * puckGlow * 22.0;

  // Siatka punktów. fwidth podaje rozmiar piksela, więc krawędzie są gładkie na każdym ekranie.
  vec2 cell = (fract(point / SPACING) - 0.5) * SPACING;
  float pixel = max(fwidth(vField.x), 0.5);
  float dots = 1.0 - smoothstep(2.2 - pixel, 2.2 + pixel, length(cell));

  vec3 side = mix(LEFT, RIGHT, smoothstep(0.3, 0.7, vField.x / FIELD.x));
  float edge = abs(vField.x / FIELD.x - 0.5) * 2.0;
  float breath = 0.85 + 0.15 * sin(uTime * 0.8 + vField.y * 0.004);

  vec3 color = BASE + side * 0.07 * edge * edge * breath;
  color += dots * (side * 0.26 + uPuckColor.rgb * puckGlow * 1.3 + light * 1.4);
  color += uPuckColor.rgb * puckGlow * 0.14 + light * 0.22;
  finalColor = vec4(color, 1.0);
}
