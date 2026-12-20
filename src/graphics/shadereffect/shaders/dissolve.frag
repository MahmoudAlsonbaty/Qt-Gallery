#version 440
// Dissolves from one picture to another through a noise pattern, with a glowing edge.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;

layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float progress;     // 0 = all `from`, 1 = all `to`
    float edge;         // width of the burning edge, in noise units
    float scale;        // size of the noise pattern
    vec4 edgeColor;
};
layout(binding = 1) uniform sampler2D from;
layout(binding = 2) uniform sampler2D to;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float noise(vec2 p) {                                 // smooth value noise
    vec2 i = floor(p), f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

void main() {
    vec2 p = qt_TexCoord0 * scale;
    float n = noise(p) * 0.65 + noise(p * 2.7) * 0.35;
    float cut = progress * (1.0 + edge) - edge;       // so 0 and 1 are fully one picture
    float m = smoothstep(cut, cut + edge * 0.25, n);  // 1 where `from` remains
    float glow = (1.0 - smoothstep(0.0, edge, abs(n - cut - edge * 0.12))) * step(0.001, progress) * step(progress, 0.999);
    vec4 c = mix(texture(to, qt_TexCoord0), texture(from, qt_TexCoord0), m);
    c.rgb += edgeColor.rgb * glow * edgeColor.a;
    fragColor = c * qt_Opacity;
}
