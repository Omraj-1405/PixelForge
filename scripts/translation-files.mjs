// The source project fetches exactly one published revision at setup.
// The runnable ZIP already contains all these files in dist.
export const revision = '99853100ed9d932987a6816e8cf7b1b6742a6116'
export const modelFiles = {
  "config.json": "871af963159a6d00721312fc21782633a389461b6dab23c76cd7c0e68236764d",
  "generation_config.json": "be22547557d41d19e39168d15ff37b0ed4accc2c2875f9ab7172df10ac558b95",
  "onnx/decoder_model_merged_quantized.onnx": "52655659006c8ce742cc761282d49b3be4e73bfbf080f1b6a546aa96170d5813",
  "onnx/encoder_model_quantized.onnx": "dc5a1b084a83019bbb9798809dea5f2d16cc30a9a257238ec93120b3c2892ebf",
  "tokenizer.json": "bcf130f7fd0c371040618d74b6f19cf252d73c6734443676016302e4b94d78bb",
  "tokenizer_config.json": "c70075dfbc0b9811f62f81f6220eeb7b9733d263018087bf4ddee9d92eb2e14f"
}
export const runtimeFiles = [
  'transformers.min.js',
  'ort-wasm-simd-threaded.jsep.mjs',
  'ort-wasm-simd-threaded.jsep.wasm'
]
