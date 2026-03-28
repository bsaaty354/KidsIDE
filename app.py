from flask import Flask, render_template
from lessons import lessons

app = Flask(__name__)

@app.route("/")
def home():
	return render_template("index.html", lessons = lessons)

if __name__ == "__main__":
	app.run(debug = True)
