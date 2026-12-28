# Иллюстрации и фото

Часть стандарта [UI-SPEC.md](../UI-SPEC.md). Общие правила, размеры, цвета, шрифты и форма блоков описаны там.

## Иллюстрации для страниц услуг

Квадратный PNG высокого разрешения с прозрачным фоном служит исходником. Для сайта экспортируем иллюстрации в WebP. Пропорции и размер подбираем по композиции и фактической рамке компонента. Для текущих карточек `.service-steps` подходит экспорт 3:2 (800 × 533 px). При адаптации сохраняем все значимые части сцены и проверяем читаемость на ширине 1400 и 375 px.

Для каждой сцены подставь описание в шаблон ниже и приложи утверждённые иллюстрации серии как референсы.

### Шаблон промпта

```text
Create a high-quality isometric vector-style illustration for a modern professional dental clinic website.

Visual style:
- Modern isometric illustration with a subtle 3/4 perspective.
- Clean, smooth, rounded geometric shapes and consistent dark navy-blue outlines.
- Flat colors with subtle gradients and soft highlights.
- Slight three-dimensional depth without photorealism.
- Friendly, professional, clean medical aesthetic.
- Consistent proportions and visual language across the collection.

Color palette:
- Primary blue: #1555B6
- Dark navy outlines: #103B80
- Secondary blue: #609AF0
- Pink accents: #E980AD
- Pale blue shadows: #D4E0F8
- Off-white: #F8FAFF
- Soft peach skin tones: #FFCCB9

Characters:
- Simplified human figures with natural proportions and minimal facial features.
- Dark blue hair and white, blue, or pink medical clothing.
- Friendly, professional body language.

Composition:
- One clearly recognizable central subject in a balanced, compact composition.
- Include only relevant dental instruments and supporting elements.
- Use a subtle pale-blue oval ground shadow when appropriate.
- Keep every object fully within the canvas, with generous empty space around the illustration.

Technical requirements:
- High-resolution square PNG with a clean, truly transparent alpha channel.
- Smooth, anti-aliased edges without background artifacts or white halos.
- No text, captions, letters, logos, watermarks, or decorative frames.

Avoid:
- Photorealism, excessive 3D rendering, thick black outlines, and harsh shadows.
- Unnecessary decorative objects and floating equipment parts.
- Anatomically incorrect teeth and unrecognizable dental equipment.

Scene to illustrate:
[INSERT SCENE DESCRIPTION HERE]

Use the attached reference illustrations as the primary visual style guide. Preserve their color palette, outline thickness, shading, proportions, and overall aesthetic.
```

## Фото

- Стоковые фото — с Pexels (свободная лицензия, автора указывать не нужно). Скачиваем в WebP через параметры CDN (`fm=webp&w=800`/`1600`), кладём в `assets/photos/`, ниже первого экрана — `loading="lazy"`.
- Не берём фото, где читаются чужие данные: адреса, телефоны, имена пациентов на снимках и экранах.
- Не подписываем стоковых людей как «наш пациент» или «наш врач»; `alt` — нейтральное описание по-словацки.
- На фото — светлокожие модели (решение владельца сайта).
