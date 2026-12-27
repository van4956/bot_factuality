"""Карта населения для восьмого вопроса и разбора ответов."""

import logging
from pathlib import Path

from aiogram.exceptions import TelegramBadRequest, TelegramNetworkError
from aiogram.types import (
    FSInputFile,
    InlineKeyboardMarkup,
    InputMediaPhoto,
    InputRichBlockParagraph,
    InputRichBlockPhoto,
    InputRichMessage,
    Message,
    RichTextItalic,
)
from aiogram.utils.i18n import get_i18n
from aiogram.utils.i18n import gettext as _

from common.locale import normalize_locale

logger = logging.getLogger(__name__)

# Иллюстрация к вопросу 8 из книги Ханса Рослинга «Фактологичность», стр. 17.
ASSETS = Path(__file__).resolve().parents[1] / "assets"
MAP_QUESTION = 8


def maps_as_text() -> str:
    """Передать те же три варианта без изображения и без подсказки ответа."""
    regions = _("Население в миллиардах: Америка, Европа, Африка, Азия")
    return (
        f"{regions}\n\n"
        "I: 1 · 1 · 1 · 4\n"
        "II: 1 · 1 · 2 · 3\n"
        "III: 2 · 1 · 1 · 3"
    )


def _map_content(text: str, map_file: Path) -> InputRichMessage:
    """Вставить карты между вопросом и разбором ответа, если он есть."""
    title, question, *details = text.split("\n\n", 2)
    blocks = [
        InputRichBlockParagraph(text=title),
        InputRichBlockParagraph(text=question),
        InputRichBlockPhoto(
            photo=InputMediaPhoto(media=FSInputFile(map_file), parse_mode=None)
        ),
    ]
    if details:
        answers, _tag, explanation = details[0].partition("<i>")
        blocks.append(InputRichBlockParagraph(text=answers.rstrip()))
        if explanation:
            blocks.append(
                InputRichBlockParagraph(
                    text=RichTextItalic(text=explanation.removesuffix("</i>"))
                )
            )
    return InputRichMessage(blocks=blocks)


async def edit_test_screen(
    message: Message,
    number: int,
    text: str,
    reply_markup: InlineKeyboardMarkup,
) -> Message:
    """Обновить тот же экран, добавив карту только для вопроса № 8."""
    if number == MAP_QUESTION:
        locale = normalize_locale(get_i18n().current_locale)
        map_file = ASSETS / f"population_maps_{locale}.png"
        if map_file.is_file():
            try:
                return await message.edit_text(
                    rich_message=_map_content(text, map_file),
                    parse_mode=None,
                    reply_markup=reply_markup,
                )
            except (TelegramBadRequest, TelegramNetworkError) as error:
                if "message is not modified" in error.message.lower():
                    return message
                logger.warning(
                    "Не удалось показать карты: %s", type(error).__name__
                )
        text = f"{text}\n\n{maps_as_text()}"
    try:
        return await message.edit_text(text=text, reply_markup=reply_markup)
    except TelegramBadRequest as error:
        if "message is not modified" in error.message.lower():
            return message
        raise
