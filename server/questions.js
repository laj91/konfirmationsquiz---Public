// Quiz data without media references
const questions = [
  {
    questionId: 1,
    question: "Which planet is known as the Red Planet?",
    answers: ["Earth", "Mars", "Venus", "Jupiter"],
    correct: 1,
    points: 1000,
  },
  {
    questionId: 2,
    question: "What is the capital of France?",
    answers: ["Madrid", "Paris", "Rom", "Berlin"],
    correct: 1,
    points: 1000,
  },
  {
    questionId: 3,
    question: "Which element has the chemical symbol O?",
    answers: ["Gold", "Osmium", "Oxygen", "Silver"],
    correct: 2,
    points: 1000,
  },
  {
    questionId: 4,
    question: "How many minutes are in one hour?",
    answers: ["30", "45", "60", "90"],
    correct: 2,
    points: 1000,
  },
  {
    questionId: 5,
    question: "Which sea animal is a mammal?",
    answers: ["Dolphin", "Tuna", "Cod", "Octopus"],
    correct: 0,
    points: 1000,
  },
  {
    questionId: 6,
    question: "Which language is primarily spoken in Brazil?",
    answers: ["Spanish", "Portuguese", "French", "Italian"],
    correct: 1,
    points: 1000,
  },
  {
    questionId: 7,
    question: "What is a polygon with three sides called?",
    answers: ["Square", "Pentagon", "Triangle", "Circle"],
    correct: 2,
    points: 1000,
  },
  {
    questionId: 8,
    question: "What color do you get by mixing blue and yellow?",
    answers: ["Purple", "Green", "Orange", "Red"],
    correct: 1,
    points: 1000,
  },
  {
    questionId: 9,
    question: "Which season comes after summer?",
    answers: ["Autumn", "Winter", "Spring", "None of these"],
    correct: 0,
    points: 1000,
  },
  {
    questionId: 10,
    question: "What is 9 times 9?",
    answers: ["72", "80", "81", "99"],
    correct: 2,
    points: 1000,
  },
  {
    questionId: 11,
    question: "Which continent is Egypt in?",
    answers: ["Africa", "Asia", "Europe", "South America"],
    correct: 0,
    points: 1000,
  },
  {
    questionId: 12,
    question: "Which of these is a programming language?",
    answers: ["HTML", "CSS", "JavaScript", "JSON"],
    correct: 2,
    points: 1000,
  },
  {
    questionId: 13,
    question: "What does a thermometer measure?",
    answers: ["Length", "Pressure", "Temperature", "Speed"],
    correct: 2,
    points: 1000,
  },
];

const questionsWithSlideshows = questions.map((question, index) => {
  const fallbackQuestionId = index + 1;
  const resolvedQuestionId = question.questionId || fallbackQuestionId;
  return {
    ...question,
    questionId: resolvedQuestionId,
    questionImage: null,
    answerImages: [],
    revealImage: null,
    revealAudio: null,
    slideshowImages: [],
  };
});

module.exports = questionsWithSlideshows;