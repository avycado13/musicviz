const file = document.getElementById("file"); // file uploader
const audio = document.getElementById("audio"); // you play audio through this
const canvas = document.getElementById("canvas"); // the tag we draw our visualizer to
const ctx = canvas.getContext("2d"); // allows us to draw to the canvas

file.onchange = () => {
	// makes the function run whenever you upload a file
	if (!file.files.length) return; // only run if a file was selected

	audio.src = URL.createObjectURL(file.files[0]); // turn your audio into usable data for your script
};

let audioCtx; // lets us interact with the browser's audio
let analyzer; // the audio analyzer!
let data; // frequency data
let pulse = 0;
let frameId;

audio.onplay = () => {
	// upon playing the song
	if (!audioCtx) {
		// make sure everything is only initialized once
		audioCtx = new AudioContext(); // if the browser-audio connection doesn't exist, create it!

		const source = audioCtx.createMediaElementSource(audio); // audio source
		analyzer = audioCtx.createAnalyser();

		source.connect(analyzer); // connect analyzer to the audio
		analyzer.connect(audioCtx.destination); // send to your speakers

		analyzer.fftSize = 128; // scary fast fourier transform, the math that lets this happen
		// analyzer.smoothingTimeConstant = 1;

		data = new Uint8Array(analyzer.frequencyBinCount); // array of frequencies!
	}

	audioCtx.resume().then(() => {
		if (!audio.paused && frameId === undefined) draw();
	});
};

function drawCircle(radius) {
	ctx.beginPath();
	ctx.arc(canvas.width / 2, canvas.height / 2, radius, 0, 2 * Math.PI);
	ctx.lineWidth = 4;
	ctx.strokeStyle = "#1d6fa5";
	ctx.stroke();
}

function draw() {
	analyzer.getByteFrequencyData(data);

	// Average the lowest frequency bins so the circle responds mostly to bass.
	const bassBins = 8;
	let bass = 0;
	for (let i = 1; i <= bassBins; i++) bass += data[i];
	bass /= bassBins;

	ctx.clearRect(0, 0, canvas.width, canvas.height);
	// Smooth the changes so the circle grows and shrinks instead of jittering.

	const delays = Array(5).fill(0);

	pulse += (bass / 255 - pulse) * 0.2;
	let delayMult = 100;
	for (let i = 0; i < delays.length; i++) {
		const previous = i === 0 ? pulse : delays[i - 1];
		delays[i] += (previous - delays[i]) * 0.15 * delayMult;
		delayMult += 10;
	}
	drawCircle(35 + pulse * 90);
	for (const delay of delays) {
		drawCircle(35 + delay);
	}
	frameId = requestAnimationFrame(draw);
}

function stopDrawing() {
	cancelAnimationFrame(frameId);
	frameId = undefined;
	pulse = 0;
	drawCircle(35);
}

audio.onpause = stopDrawing;
audio.onended = stopDrawing;
drawCircle(35);
