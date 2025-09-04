const codeInput = document.getElementById("codeInput");
const lineNumbers = document.getElementById("lineNumbers");
const runBtn = document.getElementById("runBtn");
const clearBtn = document.getElementById("clearBtn");
const consoleEl = document.getElementById("console");
const saveBtn = document.getElementById("saveBtn");
const loadBtn = document.getElementById("loadBtn");
const loadFile = document.getElementById("loadFile");

let variables = {};

// обновление номеров строк
function updateLineNumbers() {
    const lines = codeInput.value.split("\n").length;
    lineNumbers.textContent = Array.from({ length: lines }, (_, i) => i + 1).join("\n");
}
codeInput.addEventListener("input", updateLineNumbers);
updateLineNumbers();

// синхронизация скролла
codeInput.addEventListener("scroll", () => {
    lineNumbers.scrollTop = codeInput.scrollTop;
});

// вывод в консоль (новые строки сверху, с плавным скроллом)
function log(msg) {
    const div = document.createElement("div");
    div.className = "log";
    div.innerText = msg;
    consoleEl.prepend(div);
    // плавный скролл
    consoleEl.scrollTop = 0;
}

function error(line, msg) {
    const div = document.createElement("div");
    div.className = "error";
    div.innerText = `Ошибка (строка ${line}): ${msg}`;
    consoleEl.prepend(div);
    consoleEl.scrollTop = 0;
}

// очистка консоли
clearBtn.addEventListener("click", () => consoleEl.innerHTML = "");

// парсер
function runCode() {
    variables = {};
    const lines = codeInput.value.split("\n");

    lines.forEach((rawLine, i) => {
        const line = rawLine.trim();
        if (!line) return;

        try {
            const lower = line.toLowerCase();

            // print(...)
            if (lower.startsWith("print")) {
                const match = line.match(/print\s*\((.*)\)/i);
                if (!match) throw "Неверный синтаксис print";
                let content = match[1].trim();

                // запрещаем += -= *= /= внутри print
                if (/[\+\-\*\/]=/.test(content)) throw "Запрещено использовать += -= *= /= в print";

                const value = parseValue(content);
                log(value);
            }

            // var name = value
            else if (line.toLowerCase().startsWith("var ")) {
                const match = line.match(/var\s+([a-zA-Z_]\w*)\s*=\s*(.+)/);
                if (!match) throw "Неверное объявление переменной";
                const name = match[1];
                variables[name] = parseValue(match[2]);
            }

            // присваивание переменной
            else if (/^[a-zA-Z_]\w*\s*=/.test(line)) {
                const match = line.match(/^([a-zA-Z_]\w*)\s*=\s*(.+)$/);
                if (!match) throw "Неверное присваивание";
                const name = match[1];
                if (!(name in variables)) throw `Переменная "${name}" не найдена`;
                variables[name] = parseValue(match[2]);
            }

// += -= *= /=
else if (/^[a-zA-Z_]\w*\s*[\+\-\*\/]=/.test(line)) {
    const match = line.match(/^([a-zA-Z_]\w*)\s*([\+\-\*\/])=\s*(.+)$/);
    if (!match) throw "Неверная операция";
    const name = match[1], op = match[2], val = parseValue(match[3]);
    if (!(name in variables)) throw `Переменная "${name}" не найдена`;

    // проверка типа переменной: только числа
    if (typeof variables[name] === "string" || typeof val === "string") {
        throw `Нельзя использовать '${op}=' для строк`;
    }

    switch(op) {
        case "+": variables[name] += val; break;
        case "-": variables[name] -= val; break;
        case "*": variables[name] *= val; break;
        case "/": variables[name] /= val; break;
    }
}


        } catch (e) {
            error(i + 1, e);
        }
    });
}

// функция парсинга значений
function parseValue(value) {
    value = value.trim();
    // строки
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) {
        return value.slice(1, -1);
    }
    // числа
    if (!isNaN(value)) return Number(value);
    // переменные
    if (variables[value] !== undefined) return variables[value];
    // математика
    try {
        let expr = value.replace(/[a-zA-Z_]\w*/g, (v) => {
            if (variables[v] !== undefined) return variables[v];
            throw `Переменная "${v}" не найдена`;
        });
        return eval(expr);
    } catch {
        throw "Неверное выражение";
    }
}

// запуск кода
runBtn.addEventListener("click", runCode);

// сохранение кода
saveBtn.addEventListener("click", () => {
    const blob = new Blob([codeInput.value], {type: "text/plain"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "code.txt";
    a.click();
});

// загрузка кода
loadBtn.addEventListener("click", () => loadFile.click());
loadFile.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => codeInput.value = e.target.result;
    reader.readAsText(file);
});
