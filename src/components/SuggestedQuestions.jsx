import { Lightbulb } from 'lucide-react'
import './SuggestedQuestions.css'

function SuggestedQuestions({ currentQuestion, onQuestionClick }) {
  if (!currentQuestion) {
    return null
  }

  return (
    <div className="suggested-questions">
      <h3>
        <Lightbulb size={14} />
        你可以問我：
      </h3>
      <div className="questions-container">
        <button
          className="suggest-btn"
          onClick={() => onQuestionClick(currentQuestion)}
        >
          {currentQuestion}
        </button>
      </div>
    </div>
  )
}

export default SuggestedQuestions
