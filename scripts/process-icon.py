from collections import deque
import os

from PIL import Image

SRC = r"C:\Users\Josh\.cursor\projects\c-Users-Josh-Desktop-Security-extension\assets\c__Users_Josh_AppData_Roaming_Cursor_User_workspaceStorage_empty-window_images_ChatGPT_Image_May_24__2026__06_26_29_PM-f213f7b1-4b34-4d4c-bf65-10739438f6a9.png"
OUT_DIR = os.path.join(os.path.dirname(__file__), "..", "public", "icons")


def is_background(r: int, g: int, b: int) -> bool:
    # White background and the soft drop shadow on it (neutral light tones).
    avg = (r + g + b) / 3
    spread = max(r, g, b) - min(r, g, b)
    return avg > 205 and spread < 35


def remove_white_background(img: Image.Image) -> Image.Image:
    img = img.convert("RGBA")
    w, h = img.size
    pixels = img.load()
    visited = [[False] * w for _ in range(h)]
    queue = deque()

    for x in range(w):
        for y in (0, h - 1):
            if not visited[y][x] and is_background(*pixels[x, y][:3]):
                queue.append((x, y))
                visited[y][x] = True

    for y in range(h):
        for x in (0, w - 1):
            if not visited[y][x] and is_background(*pixels[x, y][:3]):
                queue.append((x, y))
                visited[y][x] = True

    while queue:
        x, y = queue.popleft()
        pixels[x, y] = (0, 0, 0, 0)
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h and not visited[ny][nx]:
                r, g, b, _ = pixels[nx, ny]
                if is_background(r, g, b):
                    visited[ny][nx] = True
                    queue.append((nx, ny))

    # Remove anti-aliased white fringe adjacent to transparency.
    for _ in range(2):
        to_clear = []
        for y in range(h):
            for x in range(w):
                r, g, b, a = pixels[x, y]
                if a == 0:
                    continue
                if r > 220 and g > 220 and b > 220:
                    for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                        if 0 <= nx < w and 0 <= ny < h and pixels[nx, ny][3] == 0:
                            to_clear.append((x, y))
                            break
        for x, y in to_clear:
            pixels[x, y] = (0, 0, 0, 0)

    return img


def to_square(img: Image.Image) -> Image.Image:
    bbox = img.getbbox()
    if not bbox:
        return img
    img = img.crop(bbox)
    cw, ch = img.size
    size = max(cw, ch)
    square = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    square.paste(img, ((size - cw) // 2, (size - ch) // 2), img)
    return square


def main() -> None:
    img = remove_white_background(Image.open(SRC))
    img = to_square(img)
    os.makedirs(OUT_DIR, exist_ok=True)

    for target in (16, 48, 128):
        resized = img.resize((target, target), Image.Resampling.LANCZOS)
        resized.save(os.path.join(OUT_DIR, f"icon-{target}.png"), "PNG")
        print(f"Wrote icon-{target}.png")


if __name__ == "__main__":
    main()
