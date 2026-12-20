from flask import Flask

app = Flask(__name__)

@app.route("/")
def home():
    return "Smart Traffic and Road Safety Management System is Running!"

if __name__ == "__main__":
    app.run(port=5000)
