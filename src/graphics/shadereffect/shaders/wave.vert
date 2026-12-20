#version 440
// Moves the vertices of a GridMesh up and down, more the further they are from the pole.
layout(location = 0) in vec4 qt_Vertex;
layout(location = 1) in vec2 qt_MultiTexCoord0;
layout(location = 0) out vec2 qt_TexCoord0;
layout(location = 1) out float shade;

layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float time;
    float amplitude;    // pixels
    float frequency;
};

void main() {
    float t = qt_MultiTexCoord0.x;                    // 0 at the pole, 1 at the free end
    float phase = t * frequency - time * 4.0;
    vec4 pos = qt_Vertex;
    pos.y += sin(phase) * amplitude * t;
    pos.x -= (1.0 - cos(phase)) * amplitude * 0.15 * t;
    shade = cos(phase) * t;                           // for lighting in wave.frag
    qt_TexCoord0 = qt_MultiTexCoord0;
    gl_Position = qt_Matrix * pos;
}
