var questions = []
var i = 0
var count = 0
var score = 0
var Ansgiven = [] // This will be properly loaded from localStorage
var previousQuestionIndex = null
var topicName = ''
const submitSound = document.getElementById('submit-sound')

const uniqueKey = 'GSG4_Rounding Whole Numbers & Estimating Sums & Differences'

function saveToLocalStorage (key, value) {
  let storageData = JSON.parse(localStorage.getItem(uniqueKey)) || {}
  storageData[key] = value
  localStorage.setItem(uniqueKey, JSON.stringify(storageData))
}

function getFromLocalStorage (key) {
  let storageData = JSON.parse(localStorage.getItem(uniqueKey)) || {}
  return storageData[key]
}

fetch('questions.json')
  .then(response => response.json())
  .then(data => {
    const urlParams = new URLSearchParams(window.location.search)
    topicName = urlParams.get('topic')
    const selectedTopic = data.topics.find(t => t.heading === topicName)
    if (selectedTopic) {
      questions = selectedTopic.questions
      count = questions.length
      const savedAnswers = getFromLocalStorage('Ansgiven')
      if (savedAnswers && Array.isArray(savedAnswers) && savedAnswers.length === count) {
        Ansgiven = savedAnswers
      } else {
        Ansgiven = new Array(count).fill(null)
      }
      saveToLocalStorage(topicName + '_totalQuestions', count)
      document.getElementById('heading').innerText = topicName || 'PS'
      const savedIndex = getFromLocalStorage('currentQuestionIndex')
      if (savedIndex !== undefined && savedIndex !== null && savedIndex < count) {
        i = savedIndex
      }
      loadButtons()
      loadQuestion(i)
      const topics = JSON.parse(localStorage.getItem('topics')) || []
      if (!topics.find(t => t.heading === topicName)) {
        topics.push(selectedTopic)
        saveToLocalStorage('topics', topics)
      }
    } else {
      document.getElementById('heading').innerText = 'Topic not found'
      document.getElementById('buttonContainer').innerHTML = 'No questions available for this topic.'
    }
  })

function loadButtons () {
  var buttonContainer = document.getElementById('buttonContainer')
  buttonContainer.innerHTML = ''
  for (var j = 0; j < questions.length; j++) {
    var btn = document.createElement('button')
    btn.className = 'btnButton btn smallbtn'
    btn.innerHTML = 'Q' + (j + 1)
    btn.setAttribute('onclick', 'abc(' + (j + 1) + ')')
    if (getFromLocalStorage(topicName + '_completed')) {
      btn.classList.add('disabled-btn')
      btn.disabled = true
    }
    buttonContainer.appendChild(btn)
  }
  updateButtonStyles()
}

function renderQuestionText (questionParts, questionElement) {
  questionElement.innerHTML = ''
  questionParts.forEach(part => {
    if (typeof part === 'string') {
      const tempDiv = document.createElement('div')
      tempDiv.innerHTML = part
      if (part.includes('<') && part.includes('>')) {
        while (tempDiv.firstChild) {
          questionElement.appendChild(tempDiv.firstChild)
        }
      } else {
        questionElement.appendChild(document.createTextNode(part))
      }
    } else if (part.fraction) {
      const { whole, numerator, denominator } = part.fraction
      const span = document.createElement('span')
      span.className = 'mixed-fraction'
      if (whole !== undefined && whole !== '') {
        span.innerHTML = `<span class="whole">${whole}</span><span class="fraction"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span>`
      } else {
        span.innerHTML = `<span class="whole">&nbsp;</span><span class="fraction"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span>`
      }
      questionElement.appendChild(span)
    }
  })
}

function loadQuestion (index) {
  var randomQuestion = questions[index]
  if (!randomQuestion) {
    console.error('No question found at index:', index)
    return
  }

  var questionElement = document.getElementById('question')

  if (Array.isArray(randomQuestion.question)) {
    renderQuestionText(randomQuestion.question, questionElement)
  } else {
    questionElement.innerHTML = randomQuestion.question
  }

  var picDiv = document.getElementById('picdiv')
  picDiv.innerHTML = ''

  if (randomQuestion.image) {
    const element = document.querySelector('.question-image-area')
    element.style.display = 'block'
    picDiv.style.display = 'flex'
    const questionQuentent = document.querySelector('.question-content')
    questionQuentent.style.display = 'flex'
    var questionImage = document.createElement('img')
    questionImage.src = randomQuestion.image
    questionImage.alt = 'Question Image'
    questionImage.style.maxWidth = '100%'
    questionImage.style.maxHeight = '300px'
    questionImage.style.objectFit = 'contain'
    questionImage.style.borderRadius = '8px'
    picDiv.appendChild(questionImage)
  } else {
    picDiv.style.display = 'none'
    const element = document.querySelector('.question-image-area')
    element.style.display = 'none'
    const questionQuentent = document.querySelector('.question-content')
    questionQuentent.style.display = 'block'
  }

  if (randomQuestion.questionSound) {
    var soundButton = document.createElement('button')
    soundButton.className = 'btn btn-sound'
    soundButton.innerText = '🔊 Play Sound'
    soundButton.onclick = function () {
      var sound = new Audio(randomQuestion.questionSound)
      sound.play()
    }
    questionElement.appendChild(soundButton)
  }

  if (!(randomQuestion.input && Array.isArray(randomQuestion.input)) || randomQuestion.htmlTemplate) {
    if (Array.isArray(randomQuestion.question)) {
      renderQuestionText(randomQuestion.question, questionElement)
    } else {
      questionElement.innerHTML = randomQuestion.question
    }
  } else {
    questionElement.innerHTML = ''
  }

  var optionsElement = document.getElementById('options')
  optionsElement.innerHTML = ''

  if (randomQuestion.htmlTemplate) {
    loadTemplateQuestion(randomQuestion, optionsElement, index)
  } else if (randomQuestion.input && Array.isArray(randomQuestion.input)) {
    loadInputQuestion(randomQuestion, optionsElement, index)
  } else if (randomQuestion.options) {
    loadOptionQuestion(randomQuestion, optionsElement, index)
  }

  updateButtonVisibility()
  updateButtonStyles()
  updateButtonText()
}

function buildRationalSet(answers, question) {
  var slots = []
  if (Array.isArray(question.question)) {
    question.question.forEach(function(part) {
      if (typeof part === 'string') {
        var matches = part.match(/______/g)
        if (matches) matches.forEach(function() { slots.push({ type: 'whole' }) })
      } else if (part.fraction) {
        var numIsBlank = part.fraction.numerator === '______'
        var denIsBlank = part.fraction.denominator === '______'
        if (numIsBlank && denIsBlank) { slots.push({ type: 'fullFraction' }) }
        else if (numIsBlank) { slots.push({ type: 'partialFraction', numBlank: true, den: part.fraction.denominator }) }
        else if (denIsBlank) { slots.push({ type: 'partialFraction', numBlank: false, num: part.fraction.numerator }) }
      }
    })
  }
  var rationals = []
  var answerIndex = 0
  slots.forEach(function(slot) {
    if (slot.type === 'fullFraction') {
      var num = parseInt(answers[answerIndex])
      var den = parseInt(answers[answerIndex+1])
      if (!isNaN(num) && !isNaN(den) && den !== 0) {
        var g = gcd(Math.abs(num), Math.abs(den))
        rationals.push((num/g) + '/' + (den/g))
      }
      answerIndex += 2
    } else if (slot.type === 'partialFraction') {
      var num = slot.numBlank ? parseInt(answers[answerIndex]) : parseInt(slot.num)
      var den = slot.numBlank ? parseInt(slot.den) : parseInt(answers[answerIndex])
      if (!isNaN(num) && !isNaN(den) && den !== 0) {
        var g = gcd(Math.abs(num), Math.abs(den))
        rationals.push((num/g) + '/' + (den/g))
      }
      answerIndex += 1
    } else {
      rationals.push(String(parseInt(answers[answerIndex])))
      answerIndex += 1
    }
  })
  return rationals.sort()
}

function gcd(a, b) {
  return b === 0 ? a : gcd(b, a % b)
}

function buildDisplayString(answers, question) {
  var slots = []
  if (Array.isArray(question.question)) {
    question.question.forEach(function(part) {
      if (typeof part === 'string') {
        var matches = part.match(/______/g)
        if (matches) matches.forEach(function() { slots.push('whole') })
      } else if (part.fraction) {
        var numIsBlank = part.fraction.numerator === '______'
        var denIsBlank = part.fraction.denominator === '______'
        if (numIsBlank && denIsBlank) { slots.push({ type: 'fullFraction', num: null, den: null }) }
        else if (numIsBlank) { slots.push({ type: 'partialFraction', numBlank: true, den: part.fraction.denominator }) }
        else if (denIsBlank) { slots.push({ type: 'partialFraction', numBlank: false, num: part.fraction.numerator }) }
      }
    })
  }
  var parts = []
  var i = 0
  var answerIndex = 0
  while (i < slots.length) {
    var slot = slots[i]
    if (slot.type === 'fullFraction') {
      parts.push(`<span class="display-fraction"><span class="fraction-part"><span class="numerator">${answers[answerIndex]}</span><span class="denominator">${answers[answerIndex+1]}</span></span></span>`)
      answerIndex += 2
    } else if (slot.type === 'partialFraction') {
      var num = slot.numBlank ? answers[answerIndex] : slot.num
      var den = slot.numBlank ? slot.den : answers[answerIndex]
      parts.push(`<span class="display-fraction"><span class="fraction-part"><span class="numerator">${num}</span><span class="denominator">${den}</span></span></span>`)
      answerIndex += 1
    } else {
      parts.push(`<span>${answers[answerIndex]}</span>`)
      answerIndex += 1
    }
    i++
  }
  return parts.join(' , ')
}

function formatTextPartsForDisplay(textParts) {
  return textParts.map(function(part) {
    if (typeof part === 'string') { return part }
    else if (part.fraction) {
      const { whole, numerator, denominator } = part.fraction
      return `<span class="display-fraction"><span class="fraction-part"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span></span>`
    }
    return ''
  }).join('')
}

function loadInputQuestion(randomQuestion, optionsElement, index) {
  optionsElement.innerHTML = '';
  optionsElement.style.display = 'flex';
  optionsElement.style.flexDirection = 'column';
  optionsElement.style.alignItems = 'center';
  optionsElement.classList.add('input-question');

  var questionContainer = document.createElement('div');
  questionContainer.className = 'question-container';
  questionContainer.style.display = 'flex';
  questionContainer.style.flexWrap = 'wrap';
  questionContainer.style.justifyContent = 'center';
  questionContainer.style.alignItems = 'center';
  questionContainer.style.gap = '5px';
  questionContainer.style.fontSize = '1.5em';
  questionContainer.style.textAlign = 'center';

  let inputIndex = 0;

  if (Array.isArray(randomQuestion.question)) {
    randomQuestion.question.forEach(part => {
      if (typeof part === 'string') {
        let stringParts = part.split('______');
        stringParts.forEach((stringPart, idx) => {
          if (stringPart) {
            if (stringPart.includes('<br>')) {
              let brParts = stringPart.split('<br>');
              brParts.forEach((brPart, brIdx) => {
                if (brPart.trim()) {
                  let span = document.createElement('span');
                  span.innerHTML = brPart;
                  questionContainer.appendChild(span);
                }
                if (brIdx < brParts.length - 1) {
                  let br = document.createElement('br');
                  questionContainer.appendChild(br);
                  let lineBreak = document.createElement('div');
                  lineBreak.style.flexBasis = '100%';
                  lineBreak.style.height = '0';
                  questionContainer.appendChild(lineBreak);
                }
              });
            } else {
              let span = document.createElement('span');
              span.innerHTML = stringPart;
              questionContainer.appendChild(span);
            }
          }
          if (idx < stringParts.length - 1 && inputIndex < randomQuestion.input.length) {
            addInputField(questionContainer, randomQuestion.input[inputIndex]);
            inputIndex++;
          }
        });
      } else if (part.fraction) {
        const { whole, numerator, denominator } = part.fraction;
        const span = document.createElement('span');
        span.className = 'mixed-fraction';
        const wholeSpan = document.createElement('span');
        wholeSpan.className = 'whole';
        wholeSpan.innerHTML = whole || '&nbsp;';
        const fractionSpan = document.createElement('span');
        fractionSpan.className = 'fraction';
        const numeratorSpan = document.createElement('span');
        numeratorSpan.className = 'numerator';
        const denominatorSpan = document.createElement('span');
        denominatorSpan.className = 'denominator';
        if (whole === '______') {
          wholeSpan.innerHTML = '';
          let input = createInputElement(randomQuestion.input[inputIndex]);
          wholeSpan.appendChild(input);
          inputIndex++;
        } else {
          wholeSpan.innerHTML = whole ? whole : '&nbsp;';
        }
        if (numerator === '______') {
          let input = createInputElement(randomQuestion.input[inputIndex]);
          numeratorSpan.appendChild(input);
          inputIndex++;
        } else {
          numeratorSpan.innerHTML = numerator;
        }
        if (denominator === '______') {
          let input = createInputElement(randomQuestion.input[inputIndex]);
          denominatorSpan.appendChild(input);
          inputIndex++;
        } else {
          denominatorSpan.innerHTML = denominator;
        }
        fractionSpan.appendChild(numeratorSpan);
        fractionSpan.appendChild(denominatorSpan);
        span.appendChild(wholeSpan);
        span.appendChild(fractionSpan);
        questionContainer.appendChild(span);
      }
    });
  } else {
    let questionText = randomQuestion.question;
    let brParts = questionText.split('<br>');
    brParts.forEach((brPart, brIdx) => {
      if (brPart.trim()) {
        let stringParts = brPart.split('______');
        stringParts.forEach((part, idx) => {
          if (part) {
            let span = document.createElement('span');
            span.innerHTML = part;
            questionContainer.appendChild(span);
          }
          if (idx < stringParts.length - 1 && inputIndex < randomQuestion.input.length) {
            addInputField(questionContainer, randomQuestion.input[inputIndex]);
            inputIndex++;
          }
        });
      }
      if (brIdx < brParts.length - 1) {
        let br = document.createElement('br');
        questionContainer.appendChild(br);
        let lineBreak = document.createElement('div');
        lineBreak.style.flexBasis = '100%';
        lineBreak.style.height = '0';
        questionContainer.appendChild(lineBreak);
      }
    });
  }

  optionsElement.appendChild(questionContainer);

  var previouslyEntered = Ansgiven[index];
  if (previouslyEntered && Array.isArray(previouslyEntered)) {
    let inputs = questionContainer.querySelectorAll('.answer-input');
    inputs.forEach((input, idx) => {
      if (previouslyEntered[idx] !== undefined) {
        input.value = previouslyEntered[idx];
      }
    });
  }
}

function loadTemplateQuestion(randomQuestion, optionsElement, index) {
  optionsElement.innerHTML = '';
  optionsElement.style.display = 'block';

  var wrapper = document.createElement('div');
  wrapper.style.textAlign = 'center';
  wrapper.innerHTML = randomQuestion.htmlTemplate;

  wrapper.querySelectorAll('.input-placeholder').forEach(function(ph, idx) {
    var input = createInputElement(randomQuestion.input[idx]);
    ph.replaceWith(input);
  });

  optionsElement.appendChild(wrapper);

  var saved = Ansgiven[index];
  if (saved && Array.isArray(saved)) {
    var inputs = wrapper.querySelectorAll('.answer-input');
    inputs.forEach(function(inp, idx) {
      if (saved[idx] !== undefined) inp.value = saved[idx];
    });
  }
}

function addInputField(container, inputField) {
  let inputElement = createInputElement(inputField);
  container.appendChild(inputElement);
}

function createInputElement(inputField) {
  let inputElement = document.createElement('input');
  inputElement.type = 'text';
  inputElement.className = 'answer-input';
  inputElement.style.padding = '8px';
  inputElement.style.fontSize = '1em';
  inputElement.style.border = '2px solid #ccc';
  inputElement.style.borderRadius = '6px';
  inputElement.style.textAlign = 'center';
  inputElement.style.width = '80px';
  inputElement.style.maxWidth = '80px';
  inputElement.addEventListener('input', function() {
    handleInputAnswerChange();
  });
  return inputElement;
}

function loadOptionQuestion (randomQuestion, optionsElement, index) {
  var hasImageOptions = randomQuestion.options.some(option => option.image)
  var hasTextOnlyOptions = randomQuestion.options.every(option => !option.image)

  if (hasImageOptions) {
    optionsElement.style.display = 'grid'
    optionsElement.style.gridTemplateColumns = 'repeat(2, 1fr)'
    optionsElement.style.gap = '1rem'
    optionsElement.style.justifyContent = 'center'
    optionsElement.classList.remove('text-only')
  } else if (hasTextOnlyOptions) {
    optionsElement.classList.add('text-only')
    optionsElement.classList.remove('input-question')
  }

  var selectedLi = null
  var defaultBackgroundColor = '#699e19'

  randomQuestion.options.forEach(function (option, idx) {
    var li = document.createElement('li')
    li.classList.add('option-container')
    li.setAttribute('onclick', 'optionContainer()')
    li.onclick = function () {
      if (selectedLi) { selectedLi.style.border = '' }
      selectedLi = li
    }

    var radioButton = document.createElement('input')
    radioButton.type = 'radio'
    radioButton.name = 'answer'
    radioButton.value = idx
    radioButton.style.display = 'none'

    if (option.image) {
      var optionWithImage = document.getElementById('options')
      optionWithImage.style.gap = '1rem'
      var optionImage = document.createElement('img')
      optionImage.src = option.image
      optionImage.alt = 'Option Image'
      optionImage.style.width = '100%'
      optionImage.style.maxWidth = '400px'
      optionImage.style.border = "3px solid black";
      optionImage.style.cursor = 'pointer'
      optionImage.onclick = function () {
        radioButton.checked = true
        optionsElement.querySelectorAll("img").forEach(img => { img.style.border = "3px solid black"; });
        optionImage.style.border = "3px solid #007bff";
        handleAnswerChange();
      };
      optionImage.onmouseover = function () {
        if (option.sound) { playOptionSound(option.sound) }
      }
      li.appendChild(optionImage)
    } else {
      var selectedButton = null
      var optionWithText = document.getElementById('options')
      optionWithText.style.display = 'grid'
      var optionTextButton = document.createElement('button')
      optionTextButton.className = 'btnOption'

      if (option.textParts) {
        option.textParts.forEach(part => {
          if (typeof part === 'string') { optionTextButton.innerHTML += part; }
          else if (part.fraction) {
            const { whole, numerator, denominator } = part.fraction;
            optionTextButton.innerHTML += `<span class="mixed-fraction"><span class="whole">${whole || ''}</span><span class="fraction"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span></span>`;
          }
        });
      } else if (option.fraction) {
        const { whole, numerator, denominator } = option.fraction;
        optionTextButton.innerHTML = `<span class="mixed-fraction"><span class="whole">${whole || ''}</span><span class="fraction"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span></span>`;
      } else {
        optionTextButton.innerHTML = option.text;
      }

      optionTextButton.onclick = function () {
        radioButton.checked = true
        var allOptionButtons = document.querySelectorAll('.btnOption')
        allOptionButtons.forEach(btn => { btn.style.backgroundColor = ''; btn.style.border = '' })
        optionTextButton.style.backgroundColor = '#e3f2fd'
        optionTextButton.style.border = '2px solid #007bff'
        optionTextButton.style.color = 'black'
        selectedButton = optionTextButton
        handleAnswerChange()
      }
      li.appendChild(optionTextButton)
    }

    li.appendChild(radioButton)
    optionsElement.appendChild(li)
  })

  var previouslySelected = Ansgiven[index];
  if (previouslySelected !== null && previouslySelected !== undefined) {
    var previouslySelectedElement = optionsElement.querySelector('input[name="answer"][value="' + previouslySelected + '"]');
    if (previouslySelectedElement) {
      previouslySelectedElement.checked = true;
      var previouslySelectedLi = previouslySelectedElement.closest('li');
      if (previouslySelectedLi) {
        var textButton = previouslySelectedLi.querySelector('.btnOption');
        if (textButton) {
          textButton.style.backgroundColor = '#e3f2fd';
          textButton.style.border = '2px solid #007bff';
          textButton.style.color = 'black';
        }
        var img = previouslySelectedLi.querySelector("img");
        if (img) {
          optionsElement.querySelectorAll("img").forEach(i => i.style.border = "3px solid black");
          img.style.border = "3px solid #007bff";
        }
      }
    }
  }
}

function handleInputAnswerChange () {
  saveCurrentAnswer()
  document.getElementById('subbtn').style.display = 'inline-block'
  document.getElementById('nextbtn').style.display = 'none'
}

function playOptionSound (option) {
  var sound = new Audio(option)
  sound.play()
}

function capitalizeFirstLetter (string) {
  return string.charAt(0).toUpperCase() + string.slice(1)
}

function getOptionLabel (option) {
  if (option.endsWith && option.endsWith('.mp3')) {
    var label = option.split('/').pop().replace('.mp3', '')
    return capitalizeFirstLetter(label)
  }
  return option.text || option
}

function handleAnswerChange () {
  saveCurrentAnswer()
  document.getElementById('subbtn').style.display = 'inline-block'
  document.getElementById('nextbtn').style.display = 'none'
}

function newques () {
  saveCurrentAnswer()
  saveToLocalStorage('currentQuestionIndex', i + 1)
  if (i === count - 1) {
    document.getElementById('questiondiv').style.textAlign = 'center'
    displayResults()
    document.getElementById('buttonContainer').style.display = 'none'
    saveToLocalStorage('currentQuestionIndex', null)
  } else {
    i++
    loadQuestion(i)
    document.getElementById('result').innerHTML = ''
    document.getElementById('subbtn').style.display = 'inline-block'
    document.getElementById('nextbtn').style.display = 'none'
    updateButtonVisibility()
    updateButtonStyles()
  }
}

function saveCurrentAnswer () {
  var currentQuestion = questions[i]
  if (currentQuestion.input && Array.isArray(currentQuestion.input)) {
    var inputs = document.querySelectorAll('.answer-input')
    var inputAnswers = []
    var hasAnswer = false
    inputs.forEach(function (input) {
      var value = input.value.trim()
      inputAnswers.push(value)
      if (value !== '') { hasAnswer = true }
    })
    Ansgiven[i] = hasAnswer ? inputAnswers : null
  } else {
    var selectedAnswer = document.querySelector('input[name="answer"]:checked')
    if (selectedAnswer) {
      Ansgiven[i] = parseInt(selectedAnswer.value)
    } else {
      Ansgiven[i] = null
    }
  }
  saveToLocalStorage('Ansgiven', Ansgiven)
}

function formatFractionForDisplay(option) {
  if (option && option.fraction) {
    const { whole, numerator, denominator } = option.fraction;
    let fractionHTML = '<span class="display-fraction">';
    if (whole !== undefined && whole !== '' && whole !== null) {
      fractionHTML += `<span class="whole-part">${whole}</span><span class="fraction-part"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span>`;
    } else {
      fractionHTML += `<span class="fraction-part"><span class="numerator">${numerator}</span><span class="denominator">${denominator}</span></span>`;
    }
    fractionHTML += '</span>';
    return fractionHTML;
  }
  return option.text || option;
}

function displayResults() {
  window.location.href = './graph.html'

  score = Ansgiven.reduce((total, answer, index) => {
    var currentQuestion = questions[index]
    var isCorrect = false
    if (currentQuestion.input && Array.isArray(currentQuestion.input)) {
      if (answer && Array.isArray(answer) && Array.isArray(currentQuestion.answer)) {
        if (currentQuestion.unorderedFractions) {
          var studentSet = buildRationalSet(answer, currentQuestion)
          var correctSet = buildRationalSet(currentQuestion.answer, currentQuestion)
          isCorrect = JSON.stringify(studentSet) === JSON.stringify(correctSet)
        } else {
          isCorrect = currentQuestion.answer.every((correctAnswer, idx) => {
            return answer[idx] && answer[idx].toLowerCase().trim() === correctAnswer.toLowerCase().trim()
          })
        }
      }
    } else {
      isCorrect = answer === currentQuestion.answer
    }
    return isCorrect ? total + 1 : total
  }, 0)

  saveToLocalStorage(topicName + '_score', score)
  saveToLocalStorage(topicName + '_completed', 'true')

  var home = "<a href='./graph.html'><b class='btn btn-success next-btn-progress'>Click here to View Report</b></a><br>"
  saveToLocalStorage(topicName + '_results_content', home)

  var questionsPerPage = 5
  var numberOfPages = Math.ceil(questions.length / questionsPerPage)
  var questionContent = ''

  for (var page = 0; page < numberOfPages; page++) {
    var start = page * questionsPerPage
    var end = Math.min(start + questionsPerPage, questions.length)
    var pageDiv = "<div class='question-page' style='display: " + (page === 0 ? 'block' : 'none') + ";'><h2>Page " + (page + 1) + '</h2>'

    for (var j = start; j < end; j++) {
      var quesgroup = questions[j]

      var questionDisplay = ''
      if (Array.isArray(quesgroup.question)) {
        questionDisplay = quesgroup.question.map(part => {
          if (typeof part === 'string') { return part }
          else if (part.fraction) { return formatFractionForDisplay(part) }
          return part
        }).join('')
      } else {
        questionDisplay = quesgroup.question
      }

      var questionImageContent = ''
      if (quesgroup.image) {
        questionImageContent = "<br><img src='" + quesgroup.image + "' alt='Question Image' style='max-width: 300px; max-height: 200px; object-fit: contain; border-radius: 8px; margin: 10px 0;'><br>"
      }

      var ansContent = ''
      var givenContent = ''

      if (quesgroup.input && Array.isArray(quesgroup.input)) {
        var correctAnswers = quesgroup.answer || []

        // ---- FIX: htmlTemplate questions use simple join, not buildDisplayString ----
        if (quesgroup.input && Array.isArray(quesgroup.input)) {
  var correctAnswers = quesgroup.answer || []
  var givenAnswers = Ansgiven[j]

  if (quesgroup.htmlTemplate) {
    var placeholderMatches = quesgroup.htmlTemplate.match(/<span class='input-placeholder'[^>]*><\/span>/g) || []
    var placeholderCount = placeholderMatches.length

    // ---- Build CORRECT answer template (all green) ----
    var correctTemplate = quesgroup.htmlTemplate
    for (var pi = 0; pi < placeholderCount; pi++) {
      var correctVal = correctAnswers[pi] ? correctAnswers[pi].trim() : '?'
      var correctBox = "<span style='display:inline-flex;align-items:center;justify-content:center;min-width:60px;padding:6px 10px;border:2px solid #22c55e;border-radius:6px;font-weight:bold;color:#22c55e;background:white;'>" + correctVal + "</span>"
      correctTemplate = correctTemplate.replace(/<span class='input-placeholder'[^>]*><\/span>/, correctBox)
    }

    // ---- Build STUDENT answer template (green if correct, red if wrong) ----
    var studentTemplate = quesgroup.htmlTemplate
    for (var pi = 0; pi < placeholderCount; pi++) {
      var studentVal = (givenAnswers && givenAnswers[pi] !== undefined && givenAnswers[pi].trim() !== '') ? givenAnswers[pi].trim() : '?'
      var correctVal = correctAnswers[pi] ? correctAnswers[pi].trim() : ''
      var isThisCorrect = studentVal !== '?' && studentVal.toLowerCase() === correctVal.toLowerCase()
      var color = isThisCorrect ? '#22c55e' : '#ef4444'
      var studentBox = "<span style='display:inline-flex;align-items:center;justify-content:center;min-width:60px;padding:6px 10px;border:2px solid " + color + ";border-radius:6px;font-weight:bold;color:" + color + ";background:white;'>" + studentVal + "</span>"
      studentTemplate = studentTemplate.replace(/<span class='input-placeholder'[^>]*><\/span>/, studentBox)
    }

    ansContent = correctTemplate
    givenContent = studentTemplate

  } else {
    // original logic for non-template input questions
    if (quesgroup.unorderedFractions) {
      ansContent = buildDisplayString(correctAnswers, quesgroup)
      var studentSet = buildRationalSet(givenAnswers, quesgroup)
      var correctSet = buildRationalSet(correctAnswers, quesgroup)
      var isCorrect = JSON.stringify(studentSet) === JSON.stringify(correctSet)
      givenContent = "<span style='color: " + (isCorrect ? 'inherit' : 'red') + ";'>" + buildDisplayString(givenAnswers, quesgroup) + '</span>'
    } else {
      ansContent = buildDisplayString(correctAnswers, quesgroup)
      if (givenAnswers && Array.isArray(givenAnswers)) {
        var isCorrect = correctAnswers.every((correctAnswer, idx) => {
          return givenAnswers[idx] && givenAnswers[idx].toLowerCase().trim() === correctAnswer.toLowerCase().trim()
        })
        givenContent = "<span style='color: " + (isCorrect ? 'inherit' : 'red') + ";'>" + buildDisplayString(givenAnswers, quesgroup) + '</span>'
      } else {
        givenContent = "<span style='color:red'>Not Answered</span>"
      }
    }
  }}

      } else {
        var ans = questions[j].options[questions[j].answer]
        var givenAnswer = Ansgiven[j] !== undefined ? questions[j].options[Ansgiven[j]] : null

        if (ans.image) {
          ansContent = "<img src='" + ans.image + "' alt='Answer Image' style='width: 400px; height: 100px;'>"
        } else if (ans.fraction) {
          ansContent = formatFractionForDisplay(ans)
        } else if (ans.textParts) {
          ansContent = formatTextPartsForDisplay(ans.textParts)
        } else {
          ansContent = getOptionLabel(ans)
        }

        if (givenAnswer) {
          var isCorrect = Ansgiven[j] === questions[j].answer
          if (givenAnswer.image) {
            givenContent = "<img src='" + givenAnswer.image + "' alt='Given Answer Image' style='width: 400px; height: 100px;" + (isCorrect ? '' : ' border: 2px solid red;') + "'>"
          } else if (givenAnswer.fraction) {
            givenContent = "<span style='color: " + (isCorrect ? 'inherit' : 'red') + ";'>" + formatFractionForDisplay(givenAnswer) + '</span>'
          } else if (givenAnswer.textParts) {
            givenContent = "<span style='color: " + (isCorrect ? 'inherit' : 'red') + ";'>" + formatTextPartsForDisplay(givenAnswer.textParts) + '</span>'
          } else {
            givenContent = "<span style='color: " + (isCorrect ? 'inherit' : 'red') + ";'>" + getOptionLabel(givenAnswer) + '</span>'
          }
        } else {
          givenContent = "<span style='color:red'>Not Answered</span>"
        }
      }

      var num = j + 1
      if (quesgroup.htmlTemplate) {
  pageDiv += 'Q.' + num + ' ' + questionDisplay + questionImageContent +
    "<br><span style='font-weight:bold;font-size:1em;'>✅ Correct Answer:</span><br>" + ansContent +
    "<br><span style='font-weight:bold;font-size:1em;'>📝 Student Answer:</span><br>" + givenContent +
    '<br><br>'
} else {
  pageDiv += 'Q.' + num + ' ' + questionDisplay + questionImageContent + '<br>Correct Answer: ' + ansContent + '<br>Answer Given: ' + givenContent + '<br><br>'
}
    }

    pageDiv += '</div>'
    questionContent += pageDiv
  }

  var paginationControls = "<div class='pagination-controls' style='text-align: center; margin-top: 20px;'>"
  for (var page = 0; page < numberOfPages; page++) {
    paginationControls += "<button class='btnOption btn btn-default' onclick='showPage(" + page + ")'>" + (page + 1) + '</button> '
  }
  paginationControls += '</div>'

  saveToLocalStorage(topicName + '_question_content', questionContent)

  document.getElementById('picdiv').innerHTML = ''
  document.getElementById('picdiv').style.display = 'none'
  document.getElementById('questiondiv').style.display = 'none'
  document.getElementById('nextbtn').style.textAlign = 'center'

  confetti({ particleCount: 200, spread: 70, origin: { y: 0.6 } })
  var sound = new Audio('./assests/sounds/well-done.mp3')
  sound.play()
}

function showPage (page) {
  var pages = document.querySelectorAll('.question-page')
  pages.forEach((p, index) => {
    p.style.display = index === page ? 'block' : 'none'
  })
}

function checkAnswer () {
  submitSound.play()
  saveCurrentAnswer()
  saveToLocalStorage('currentQuestionIndex', i)
  document.getElementById('subbtn').style.display = 'none'
  document.getElementById('nextbtn').style.display = 'inline-block'
  updateButtonStyles()
}

function abc (x) {
  saveCurrentAnswer()
  i = x - 1
  saveToLocalStorage('currentQuestionIndex', i)
  loadQuestion(i)
  document.getElementById('result').innerHTML = ''
  document.getElementById('subbtn').style.display = 'inline-block'
  document.getElementById('nextbtn').style.display = 'none'
  updateButtonStyles()
}

function updateButtonVisibility () {
  var currentQuestion = questions[i]
  var hasAnswer = false
  if (currentQuestion.input && Array.isArray(currentQuestion.input)) {
    var inputs = document.querySelectorAll('.answer-input')
    inputs.forEach(function (input) {
      if (input.value.trim() !== '') { hasAnswer = true }
    })
  } else {
    var selectedAnswer = document.querySelector('input[name="answer"]:checked')
    hasAnswer = selectedAnswer !== null
  }
  if (hasAnswer) {
    document.getElementById('subbtn').style.display = 'inline-block'
    document.getElementById('nextbtn').style.display = 'none'
  } else {
    document.getElementById('subbtn').style.display = 'none'
    document.getElementById('nextbtn').style.display = 'none'
  }
}

function updateButtonStyles () {
  var buttonContainer = document.getElementById('buttonContainer')
  if (buttonContainer) {
    var buttons = buttonContainer.getElementsByTagName('button')
    for (var j = 0; j < buttons.length; j++) {
      buttons[j].classList.remove('answered-btn', 'current-btn', 'unanswered-btn')
    }
    for (var j = 0; j < buttons.length; j++) {
      var hasValidAnswer = false
      var answer = Ansgiven[j]
      if (Array.isArray(answer)) {
        hasValidAnswer = answer.some(val => val && val.trim() !== '')
      } else {
        hasValidAnswer = answer !== null && answer !== undefined
      }
      if (j === i) {
        // current question - default style
      } else if (hasValidAnswer) {
        buttons[j].classList.add('answered-btn')
      } else {
        buttons[j].classList.add('unanswered-btn')
      }
    }
  }
}

function updateButtonText () {
  var nextButton = document.getElementById('nextbtn')
  if (i === count - 1) {
    nextButton.innerHTML = 'FINISH TEST'
    nextButton.onclick = function () { newques() }
  } else {
    nextButton.innerHTML = 'Next'
  }
}