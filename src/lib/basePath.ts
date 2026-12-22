// GitHub Pages처럼 하위 경로에 배포될 때 붙는 접두어 (next.config.ts와 같은 값)
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** 하위 경로를 붙인 내부 주소. 예: withBase("/admin/") */
export const withBase = (path: string) => `${BASE_PATH}${path}`;
