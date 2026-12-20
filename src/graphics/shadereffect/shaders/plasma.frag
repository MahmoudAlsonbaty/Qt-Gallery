#version 440
// An animated background made from sine waves. No source texture at all.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;

layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float time;
    float scale;
    vec4 color1;
    vec4 color2;
    vec4 color3;
};

void main() {
    vec2 p = (qt_TexCoord0 - 0.5) * scale;
    p.x *= 1.6;
    float v = sin(p.x + time)
            + sin((p.y + time) * 0.7)
            + sin((p.x + p.y + time) * 0.6)
            + sin(length(p + vec2(sin(time * 0.4), cos(time * 0.3))) * 1.6);
    float t = 0.5 + 0.5 * sin(v * 1.2);
    vec3 c = t < 0.5 ? mix(color1.rgb, color2.rgb, t * 2.0) : mix(color2.rgb, color3.rgb, t * 2.0 - 1.0);
    fragColor = vec4(c, 1.0) * qt_Opacity;
}
