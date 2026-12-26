// Парсер

//Функция получения мета-информации страницы

function metaInfo() {
  const meta = {};

  const titleSelect = document.querySelector("head title");
  const title = titleSelect.textContent.split("—");
  meta.title = title[0].trim();

  const descriptionSelect = document.querySelector('[name="description"]');
  const description = descriptionSelect.getAttribute("content");
  meta.description = description.trim();

  const keywordsSelect = document.querySelector('[name="keywords"]');
  const keywordsArray = keywordsSelect.getAttribute("content").split(",");
  const keywords = keywordsArray.map((element) => element.trim());
  meta.keywords = keywords;

  const htmlSelect = document.querySelector("html");
  const language = htmlSelect.getAttribute("lang");
  meta.language = language.trim();

  const ogSelect = document.querySelectorAll("[property]");
  const opengraphArray = Array.from(ogSelect);

  const opengraph = opengraphArray.reduce((acc, elementMeta, index) => {
    const property = elementMeta.getAttribute("property").split(":");
    const content = elementMeta.getAttribute("content").split("—"); //Третья ошибка тестов - взять заголовок только до '—'

    return {
      ...acc,
      [property[1].trim()]: content[0].trim(),
    };
  }, {});

  meta.opengraph = opengraph;

  return meta;
}

//Валюта - переиспользуемая функция в cardInfo и additionalInfo
function currencyFn(priceWithcurrency) {
  let currency = "";
  if (priceWithcurrency.replace(/[^$€₽]/g, "") === "$") {
    currency = "USD";
  } else if (priceWithcurrency.replace(/[^$€₽]/g, "") === "€") {
    currency = "EUR";
  } else if (priceWithcurrency.replace(/[^$€₽]/g, "") === "₽") {
    currency = "RUB";
  } else {
    currency = "";
  }

  return currency;
}

//Цена - переиспользуемая функция в cardInfo
//1. Сначала заменяем запятую на точку (чтобы корректно парсить дробные числа вроде 50,50).
//2. Удаляем всё(замена пустой строкой), кроме цифр, точки и минуса [^\d.-]. Флаг g - заменятся все такие символы, а не только первый.
// 3. Преобразуем в число.
// 4. Проверяем на NaN: если значение не число — возвращаем 0.

function priceNumberfn(priceAlltext) {
  const cleanPrice = priceAlltext.replace(",", ".").replace(/[^\d.-]/g, "");
  const priceNum = Number(cleanPrice);

  // Если получилось NaN (например, "бесплатно", "от 50"), возвращаем 0
  return isNaN(priceNum) ? 0 : priceNum;
}

//Функция получения данных карточки товара

function cardInfo() {
  const product = {};

  //Идентификатор товара
  const productSelect = document.querySelector("[data-id]");
  product.id = productSelect.dataset.id;

  //Название товара
  const titleSelect = document.querySelector("h1");
  const titleText = titleSelect.textContent;
  product.name = titleText;

  //Статус лайка
  const likeSelect = document.querySelector(".preview figure button");
  const classList = likeSelect.className;
  const isLiked = classList.includes("active");
  product.isLiked = isLiked;

  //Массивы бирок, категорий и скидок
  const tagsSelect = document.querySelectorAll(".about .tags span");
  const tagsArray = Array.from(tagsSelect);
  const greenArray = [];
  const redArray = [];
  const blueArray = [];
  const tagsObject = tagsArray.reduce((acc, element) => {
    if (element.className === "green") {
      greenArray.push(element.textContent);
    }
    if (element.className === "red") {
      redArray.push(element.textContent);
    }
    if (element.className === "blue") {
      blueArray.push(element.textContent);
    }
    return (acc = {
      category: greenArray,
      discount: redArray,
      label: blueArray,
    });
  }, {});
  product.tags = tagsObject;

  //Цена товара с учётом скидки
  const priceDiscountselect = document.querySelector(".about .price");
  //childNodes[0] не гарантирует получение текстового узела с ценой —
  // первым может оказаться элемент или комментарий. Чтобы надёжно извлечь текст, нужно отфильтровать узлы по типу.
  const textNodes = Array.from(priceDiscountselect.childNodes).filter(
    (node) => node.nodeType === 3,
  ); // nodeType 3 — текстовый узел
  const priceText = textNodes[0] ? textNodes[0].textContent : "";
  /*Разберём по частям:
  textNodes[0] — пытаемся взять первый элемент из массива текстовых узлов. Если массив пустой, получится undefined.
  ? — тернарный оператор: если слева значение «истинное» (не undefined, не null, не 0, не ''), выполняется часть до двоеточия; иначе — после.
  textNodes[0].textContent — берём текст из первого текстового узла (эта часть выполнится, только если узел есть).
  :'' — если текстовых узлов нет, присваиваем пустую строку ''.
  Зачем это нужно: без такой проверки при пустом массиве textNodes[0].textContent вызвал бы ошибку Cannot read properties of undefined.
  */
  const priceDiscountnum = priceNumberfn(priceText);
  product.price = priceDiscountnum;

  //Цена товара без скидки
  const priceSelect = document.querySelector(".about .price span");
  const price = priceSelect.textContent;
  const priceNum = priceNumberfn(price);
  product.oldPrice = priceNum;

  //Размер скидки разница и процент
  let discount;
  let discountPercent;
  if (priceDiscountnum > 0 && priceNum - priceDiscountnum > 0) {
    discount = priceNum - priceDiscountnum;
    discountPercent = ((100 * discount) / priceNum).toFixed(2) + "%";
  } else {
    discount = "";
    discountPercent = "0%";
  }
  product.discount = discount;
  product.discountPercent = discountPercent;

  //Валюта
  product.currency = currencyFn(priceText);

  //Свойства товара
  const propertiesSelect = document.querySelectorAll(".properties li");
  const propertiesArray = Array.from(propertiesSelect);
  const properties = propertiesArray.reduce((acc, element) => {
    return (acc = {
      ...acc,
      [element.firstElementChild.textContent]:
        element.lastElementChild.textContent,
    });
  }, {});
  product.properties = properties;

  //Полное описание

  /*Мой ненадежный способ с indexOf и другой работой с текстом
  const descriptionSelect = document.querySelector('.about .description');
  const descriptionInner = descriptionSelect.innerHTML.trim(); //Очистим от пробелов и переводов строк по краям с trim()
  const descriptionArray = descriptionInner.split('\n');
  const description = descriptionArray.reduce((acc, element) => {
    const el = element.trim();
    const indexfirst = el.indexOf(' ');
    const indexlast = el.indexOf('">');
    if(indexlast !== -1) { 
      const firstPart = el.slice(0, indexfirst);
      const secondPart = el.slice(indexlast + 1);
      acc.push(firstPart + secondPart);
    } else {
      acc.push(el);
    }
    return acc;
  }, []).join('\n                ');
  product.description = description;
  */

  //Работайте с DOM, когда это возможно (cloneNode, querySelectorAll) - надеждый способ

  const descriptionSelect = document.querySelector(".about .description");
  if (!descriptionSelect) {
    //Проверка, есть ли элемент .description вообще в DOM
    product.description = ""; //Если нет, то запишется пустая строка ИНАЧЕ ошибка браузера
    return;
  }

  // Клонируем элемент, чтобы не сломать страницу для пользователя. Если удалять атрибуты у оригинала, то на странице все сломается.
  //А так мы в копии "поиграем" и запишем, что нам нужно для статистики
  const clone = descriptionSelect.cloneNode(true); //cloneNode(true) создаёт полную копию DOM‑поддерева

  clone.querySelectorAll("*").forEach((el) => {
    //querySelectorAll('*') находит все теги внутри
    for (const attr of el.attributes) {
      //Использование прохода с forEach не сработает, так как это не массив, а NamedNodeMap
      el.removeAttribute(attr.name); //attr.name — это имя атрибута (например, class, id, style и т. п.)
    } //removeAttribute убирает каждый атрибут — безопасно и предсказуемо
  }); //В переменную не сохраняем, так как forEach ничего не возвращает, а мутирует clone

  product.description = clone.innerHTML.trim(); //innerHTML возвращает HTML с сохранённой структурой и ощищенный от атрибутов

  //Массив фотографий
  const previewSelect = document.querySelectorAll(".preview nav button img");
  const previewArray = Array.from(previewSelect);

  const buttonSelect = document.querySelectorAll(".preview nav button");
  const buttonArray = Array.from(buttonSelect);
  const disabledButton = buttonArray.find((element) =>
    element.hasAttribute("disabled"),
  );
  const disabledImg = disabledButton.querySelector("img");

  const disabledElementobject = {
    ["preview"]: disabledImg.getAttribute("src"),
    ["full"]: disabledImg.getAttribute("data-src"),
    ["alt"]: disabledImg.getAttribute("alt"),
  };

  const preview = previewArray.reduce(
    (acc, element) => {
      acc.push({
        ["preview"]: element.getAttribute("src"),
        ["full"]: element.getAttribute("data-src"),
        ["alt"]: element.getAttribute("alt"),
      });
      return acc;
    },
    [disabledElementobject],
  );

  //Удаляем дубли из массива:
  //findIndex() возвращает индекс первого объекта с таким же id,
  //filter() включает в результат только те эл-ты, на которых предикат вернула true

  const previewUnique = preview.filter(
    (
      obj,
      idx,
      arr, //Функция коллбэк-предикат возвращает в filter false/true
    ) => idx === arr.findIndex((t) => t.preview === obj.preview), //Останавливает проход по массиву при первом совпадении значений preview, возвращая индекс или -1
  );
  product.images = previewUnique;

  return product;
}

//Пояснение к additionalInfo и reviewsInfo:
//Находим в DOM элементы по каждому селектору, объединяя их в отдельные массивы (один массив содержит один вид селектора).
//В каждом массиве элемент с одинаковым индексом принадлежит одному объекту.
//Собираем общий массив объектов, беря по одному эл-ту из каждого массива для группировки одно объекта.

//Функция получения массива дополнительных товаров

function additionalInfo() {
  const nameSelect = document.querySelectorAll(".suggested .items article h3");
  const descriptionSelect = document.querySelectorAll(
    ".suggested .items article p",
  );
  const imageSelect = document.querySelectorAll(
    ".suggested .items article img",
  );
  const priceSelect = document.querySelectorAll(".suggested .items article b");

  const nameArray = Array.from(nameSelect);
  const descriptionArray = Array.from(descriptionSelect);
  const imageArray = Array.from(imageSelect);
  const priceArray = Array.from(priceSelect);

  const suggested = nameArray.reduce((acc, h3, ind) => {
    acc.push({
      ["name"]: h3.textContent,
      ["description"]: descriptionArray[ind].textContent,
      ["image"]: imageArray[ind].getAttribute("src"),
      ["price"]: priceArray[ind].textContent
        .replace(",", ".")
        .replace(/[^\d.-]/g, ""), //В число менять тип НЕ нужно, тесты не проходят
      ["currency"]: currencyFn(priceArray[ind].textContent),
    });

    return acc;
  }, []);

  return suggested;
}

//Функция получения массива обзоров

function reviewsInfo() {
  const ratingSelect = document.querySelectorAll(
    ".reviews .items article .rating",
  );
  const avatarSelect = document.querySelectorAll(
    ".reviews .items article .author img",
  );
  const nameSelect = document.querySelectorAll(
    ".reviews .items article .author span",
  );
  const titleSelect = document.querySelectorAll(
    ".reviews .items article div .title",
  );
  const descriptionSelect = document.querySelectorAll(
    ".reviews .items article div p",
  );
  const dateSelect = document.querySelectorAll(
    ".reviews .items article .author i",
  );

  const ratingArray = Array.from(ratingSelect);
  const avatarArray = Array.from(avatarSelect);
  const nameArray = Array.from(nameSelect);
  const titleArray = Array.from(titleSelect);
  const descriptionArray = Array.from(descriptionSelect);
  const dateArray = Array.from(dateSelect);

  //Рейтинг
  const ratingChild = ratingArray.reduce((acc, element) => {
    let sum = 0;
    Array.from(element.children).forEach((span) => {
      if (span.getAttribute("class") === "filled") {
        sum = sum + 1;
      }
    });

    acc.push(sum);

    return acc;
  }, []);

  const reviews = ratingChild.reduce((acc, num, ind) => {
    acc.push({
      ["rating"]: num,
      ["author"]: {
        ["avatar"]: avatarArray[ind].getAttribute("src"),
        ["name"]: nameArray[ind].textContent,
      },
      ["title"]: titleArray[ind].textContent,
      ["description"]: descriptionArray[ind].textContent,
      ["date"]: dateArray[ind].textContent.replace(/['/']/g, "."), //флаг записывается /[что менять]/g
    });

    return acc;
  }, []);

  return reviews;
}

function parsePage() {
  // Вызываем свои же функции напрямую без передачи их в качестве аргументов (иначе тесты не работают)

  return {
    meta: metaInfo(),
    product: cardInfo(),
    suggested: additionalInfo(),
    reviews: reviewsInfo(),
  };
}

window.parsePage = parsePage;
