//! Debug CSV output binary

#[cfg(not(target_arch = "wasm32"))]
use soul_core::debug_csv_output::debug_csv_disk_output;

#[cfg(target_arch = "wasm32")]
fn main() {
    panic!("Debug binaries are not supported in WASM environment");
}

#[cfg(not(target_arch = "wasm32"))]
fn main() {
    debug_csv_disk_output();
}
