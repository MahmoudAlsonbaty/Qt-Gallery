#version 440
// Shades the waving flag: folds facing away from the light are darker.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 1) in float shade;
layout(location = 0) out vec4 fragColor;

layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float time;
    float amplitude;
    float frequency;
};
layout(binding = 1) uniform sampler2D source;

void main() {
    vec4 c = texture(source, qt_TexCoord0);
    c.rgb *= 0.82 + 0.18 * shade;
    fragColor = c * qt_Opacity;
}
