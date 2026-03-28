let pyodideReady = null;
let currentLessonIndex = 0;

async function loadPyodideAndPackages(){
	const outputElement = document.getElementById("output");
	outputElement.textContent = "Please wait for program to finish loading";

	const pyodide = await loadPyodide();

	outputElement.textContent = "Program is ready";
	return pyodide;
}

pyodideReady = loadPyodideAndPackages();

function updateLessonButtons(){
	const previousButton = document.getElementById("previous-button");
	const nextButton = document.getElementById("next-button");

	previousButton.disabled = currentLessonIndex === 0;
	nextButton.disabled = currentLessonIndex === lessons.length - 1;
}

function showLesson(index){
	const lessonTitle = document.getElementById("lesson-title");
	const lessonDescription = document.getElementById("lesson-description");
	const codeBox = document.getElementById("code");
	const outputElement = document.getElementById("output");

	const lesson = lessons[index];

	lessonTitle.textContent = lesson.title;
	lessonDescription.textContent = lesson.description;
	codeBox.value = lesson.starter_code;
	outputElement.textContent = "";

	updateLineNumbers();
	syncScroll();
	updateLessonButtons();
}

function nextLesson(){
	if(currentLessonIndex < lessons.length - 1){
		currentLessonIndex++;
		showLesson(currentLessonIndex);
	}
}

function previousLesson(){
	if(currentLessonIndex > 0){
		currentLessonIndex--;
		showLesson(currentLessonIndex);
	}
}

function resetCode(){
	const codeBox = document.getElementById("code");
	const outputElement = document.getElementById("output");

	codeBox.value = lessons[currentLessonIndex].starter_code;
	outputElement.textContent = "";

	updateLineNumbers();
	syncScroll();
}

function extractLineNumber(errorMessage){
	const match = errorMessage.match(/File "<user_code>", line (\d+)/);

	if(match){
		return parseInt(match[1], 10);
	}

	return null;
}

function highlightErrorLine(lineNumber){
	if(!lineNumber) return;

	const textarea = document.getElementById("code");
	const lines = textarea.value.split("\n");

	if(lineNumber < 1 || lineNumber > lines.length) return;

	let start = 0;

	for(let i = 0; i < lineNumber - 1; i++){
		start += lines[i].length + 1;
	}

	const end = start + lines[lineNumber - 1].length;

	textarea.focus();
	textarea.setSelectionRange(start, end);

	const lineHeight = 22;
	textarea.scrollTop = (lineNumber - 1) * lineHeight;
}

function missingColon(code){
	const lines = code.split("\n");

	for(let line of lines){
		const trimmed = line.trim();

		if(
			(trimmed.startsWith("for ")||
			trimmed.startsWith("if ")||
			trimmed.startsWith("while ")||
			trimmed.startsWith("def ")||
			trimmed.startsWith("elif ")||
			trimmed.startsWith("else")) &&
			!trimmed.endsWith(":")
		) {
			return true;
		}
	}
	
	return false;
}

function unclosedParOrQuote(message){
	return(
		message.includes("was never closed")||
		message.includes("unterminated string")||
		message.includes("'(' was never closed") ||
		message.includes("unexpected EOF")
	);
}

function getFriendlyErrorMessage(error, code){
	const message = error.toString();

	if(message.includes("SyntaxError")){
		if(missingColon(code)){
			return "Uh oh! It looks like you may have forgotten a colon (:). Python needs a colon after lines containing words like for, if, elif, while, and def."
		}
		if(unclosedParOrQuote(message)){
			return "Uh oh! It looks like you code is missing something. Check for a missing, parenthesis, quotation mark, or bracket.";
		}
		return "Uh oh! There is a mistake in your code. Check your spelling, parentheses, and quotation mark placement.";
	}

	if(message.includes("NameError")){
		return "Hmmm... it looks like you are using a variable that hasn't been created yet.";
	}

	if(message.includes("IndentationError")){
		return "Uh oh! Please check your indentation. Python needs proper spacing to run correctly.";
	}

	if(message.includes("TypeError")){
		return "Uh oh! That operation does not work with those types of values. Try checking your values.";
	}

	if(message.includes("ZeroDivisionError")){
		return "You can't divide by zero. Please try again.";
	}

	return "Oh no! There is an error in your code. Please double check your work.";
}

function updateLineNumbers(){
	const textarea = document.getElementById("code");
	const lineNumbers = document.getElementById("line-numbers");

	const lineCount = textarea.value.split("\n").length;
	let numbers = "";

	for(let i = 1; i <= lineCount; i++){
		numbers += i + "\n";
	}

	lineNumbers.textContent = numbers;
}

function syncScroll(){
	const textarea = document.getElementById("code");
	const lineNumbers = document.getElementById("line-numbers");

	lineNumbers.scrollTop = textarea.scrollTop;
}

async function runCode(){
	const code = document.getElementById("code").value;
	const outputElement = document.getElementById("output");

	try{
		const pyodide = await pyodideReady;
		pyodide.globals.set("user_code", code);
		let result = await pyodide.runPythonAsync(`
			import sys
			from io import StringIO

			backup = sys.stdout
			sys.stdout = StringIO()

			try:
				exec(compile(user_code, "<user_code>", "exec"))
				output = sys.stdout.getvalue()
			finally:
				sys.stdout = backup
			output
		`);
		outputElement.textContent = result || "";
	}
	catch(error){
		const errorText = error.toString();

		const lineNumber = extractLineNumber(errorText);

		let message = getFriendlyErrorMessage(error, code);

		if(lineNumber !== null){
			message += `\n\nError on line ${lineNumber}.`;
			highlightErrorLine(lineNumber);
		}

		outputElement.textContent = message + "\n\n(" + error + ")";
	}
}

document.addEventListener("DOMContentLoaded", () => {
	showLesson(currentLessonIndex);

	const textarea = document.getElementById("code");

	updateLineNumbers();

	textarea.addEventListener("input", updateLineNumbers);
	textarea.addEventListener("scroll", syncScroll);

	textarea.addEventListener("keydown", function(e) {
		if(e.key === "Tab"){
			e.preventDefault();

			const start = this.selectionStart;
			const end = this.selectionEnd;

			const spaces = "    ";

			this.value =
				this.value.substring(0, start) + 
				spaces + 
				this.value.substring(end);

			this.selectionStart = this.selectionEnd = start + spaces.length;

			updateLineNumbers();
		}
	});
});
