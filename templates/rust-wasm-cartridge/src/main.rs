use macroquad::prelude::*;

#[macroquad::main("Tech Force Arcade // Rust WASM Cartridge")]
async fn main() {
    let mut player_x = 320.0_f32;
    let mut score: u32 = 0;
    let mut packet_x = 200.0_f32;
    let mut packet_y = 0.0_f32;

    loop {
        clear_background(Color::from_rgba(7, 13, 31, 255));

        let dt = get_frame_time();
        if is_key_down(KeyCode::Left) || is_key_down(KeyCode::A) {
            player_x = (player_x - 340.0 * dt).max(24.0);
        }
        if is_key_down(KeyCode::Right) || is_key_down(KeyCode::D) {
            player_x = (player_x + 340.0 * dt).min(screen_width() - 56.0);
        }

        packet_y += 220.0 * dt;
        let player_y = screen_height() - 48.0;

        // Catch incoming federal packet
        if (packet_x - player_x).abs() < 36.0 && (packet_y - player_y).abs() < 26.0 {
            score += 100;
            packet_y = 0.0;
            packet_x = rand::gen_range(40.0, screen_width() - 40.0);
        } else if packet_y > screen_height() {
            packet_y = 0.0;
            packet_x = rand::gen_range(40.0, screen_width() - 40.0);
        }

        draw_rectangle(player_x, player_y, 52.0, 14.0, Color::from_rgba(56, 189, 248, 255));
        draw_rectangle(packet_x, packet_y, 16.0, 16.0, Color::from_rgba(250, 204, 21, 255));

        draw_text(
            &format!("TECH FORCE RUST/WASM CARTRIDGE  |  SCORE: {}", score),
            20.0,
            32.0,
            24.0,
            WHITE,
        );
        draw_text(
            "Use A/D or Arrow Keys to catch packets. Win -> techforce.gov",
            20.0,
            58.0,
            18.0,
            Color::from_rgba(148, 163, 184, 255),
        );

        next_frame().await
    }
}
