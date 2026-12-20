#version 440
// A camera-app style filter: warm/sepia tone, vignette and film grain.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;

layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float sepia;        // 0…1
    float vignette;     // 0…1
    float grain;        // 0…1
    float time;         // changes the grain every frame
};
layout(binding = 1) uniform sampler2D source;

void main() {
    vec4 c = texture(source, qt_TexCoord0);
    float grey = dot(c.rgb, vec3(0.299, 0.587, 0.114));
    vec3 toned = vec3(grey) * vec3(1.07, 0.95, 0.78);
    c.rgb = mix(c.rgb, toned, sepia);

    vec2 d = qt_TexCoord0 - 0.5;
    c.rgb *= 1.0 - vignette * smoothstep(0.25, 0.75, length(d) * 1.2);

    float n = fract(sin(dot(qt_TexCoord0 * 640.0 + time, vec2(12.9898, 78.233))) * 43758.5453);
    c.rgb += (n - 0.5) * grain * 0.25;
    fragColor = c * qt_Opacity;
}
