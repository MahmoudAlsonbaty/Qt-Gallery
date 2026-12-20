#version 440
// Pixelates only inside `area`, e.g. to hide a card number or a face.
layout(location = 0) in vec2 qt_TexCoord0;
layout(location = 0) out vec4 fragColor;

layout(std140, binding = 0) uniform buf {
    mat4 qt_Matrix;
    float qt_Opacity;
    float blockSize;    // pixels
    vec2 itemSize;      // the item's size in pixels
    vec4 area;          // x, y, width, height, all 0…1
};
layout(binding = 1) uniform sampler2D source;

void main() {
    vec2 uv = qt_TexCoord0;
    bool inside = uv.x >= area.x && uv.x <= area.x + area.z
               && uv.y >= area.y && uv.y <= area.y + area.w;
    if (inside) {
        vec2 block = vec2(blockSize) / itemSize;
        uv = (floor(uv / block) + 0.5) * block;       // sample the middle of each block
    }
    fragColor = texture(source, uv) * qt_Opacity;
}
