#version 300 es
in vec2 aPosition;
out vec2 vField;

uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;

void main() {
  // Pozycja w jednostkach boiska trafia do shadera fragmentów, więc wzór nie zależy od rozdzielczości.
  vField = aPosition;
  mat3 matrix = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
  gl_Position = vec4((matrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
}
