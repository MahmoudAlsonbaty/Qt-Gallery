#version 440
// A water ripple spreading out from `center`. Each pixel samples the source a little
// off to the side, by an amount that follows a sine wave and fades with distance.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;

layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;     // always first: set by Qt
    float qt_Opacity;   // always second: the item's opacity
    float time;         // seconds since the tap
    float amplitude;
    float frequency;
    float aspect;       // width / height, so the rings stay round
    vec2 center;        // 0…1 in item coordinates
};
layout(binding = 1) uniform sampler2D source;

void main() {
    vec2 d = qt_TexCoord0 - center;
    d.x *= aspect;
    float dist = length(d);
    float front = time * 0.45;                         // how far the wave has travelled
    float envelope = exp(-abs(dist - front) * 9.0) * exp(-time * 0.7);
    float wave = sin(dist * frequency - time * 12.0) * amplitude * envelope;
    vec2 dir = dist > 0.0001 ? d / dist : vec2(0.0);
    vec2 uv = qt_TexCoord0 + dir * wave * vec2(1.0 / aspect, 1.0);
    vec4 c = texture(source, uv);
    c.rgb += wave * 4.0;                               // light catching the crests
    fragColor = c * qt_Opacity;
}
