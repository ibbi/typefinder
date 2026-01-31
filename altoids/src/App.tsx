import { useState, useEffect, useCallback } from 'react'
import './App.css'

interface Person {
  name: {
    first: string
    last: string
  }
  picture: {
    large: string
  }
  nat: string // nationality - stored but not displayed
}

type Gender = 'male' | 'female'

const NATIONALITIES = 'us,gb,fr,de,es,au,br,mx,in,ir,nl,nz,no,dk,fi,tr'

function GenderSelect({ onSelect }: { onSelect: (gender: Gender) => void }) {
  return (
    <div className="container">
      <h1 className="title">Altoids</h1>
      <p className="subtitle">Appreciate the diversity of people around the world</p>

      <div className="gender-select">
        <p className="gender-prompt">I'd like to see photos of:</p>
        <div className="gender-buttons">
          <button
            className="gender-button"
            onClick={() => onSelect('male')}
          >
            <span className="gender-icon">M</span>
            <span className="gender-label">Men</span>
          </button>
          <button
            className="gender-button"
            onClick={() => onSelect('female')}
          >
            <span className="gender-icon">W</span>
            <span className="gender-label">Women</span>
          </button>
        </div>
      </div>
    </div>
  )
}

function PhotoStack({ gender }: { gender: Gender }) {
  const [people, setPeople] = useState<Person[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [direction, setDirection] = useState<'left' | 'right' | null>(null)
  const [imageLoaded, setImageLoaded] = useState(false)

  useEffect(() => {
    const fetchPeople = async () => {
      try {
        const response = await fetch(
          `https://randomuser.me/api/?results=20&gender=${gender}&nat=${NATIONALITIES}&inc=name,picture,nat`
        )
        if (!response.ok) throw new Error('Failed to fetch')
        const data = await response.json()
        setPeople(data.results)
        setLoading(false)
      } catch {
        setError('Failed to load people. Please try again.')
        setLoading(false)
      }
    }
    fetchPeople()
  }, [gender])

  const goNext = useCallback(() => {
    if (currentIndex < people.length - 1) {
      setDirection('left')
      setImageLoaded(false)
      setTimeout(() => {
        setCurrentIndex(i => i + 1)
        setDirection(null)
      }, 200)
    }
  }, [currentIndex, people.length])

  const goPrev = useCallback(() => {
    if (currentIndex > 0) {
      setDirection('right')
      setImageLoaded(false)
      setTimeout(() => {
        setCurrentIndex(i => i - 1)
        setDirection(null)
      }, 200)
    }
  }, [currentIndex])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') goPrev()
      if (e.key === 'ArrowRight') goNext()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [goNext, goPrev])

  if (loading) {
    return (
      <div className="container">
        <h1 className="title">Altoids</h1>
        <div className="loading">
          <div className="loading-spinner"></div>
          <span>Loading faces...</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container">
        <h1 className="title">Altoids</h1>
        <div className="error">{error}</div>
      </div>
    )
  }

  const currentPerson = people[currentIndex]

  return (
    <div className="container">
      <h1 className="title">Altoids</h1>
      <p className="subtitle">Appreciate the diversity of people around the world</p>

      <div className="card-stack">
        {/* Background cards for depth effect */}
        {currentIndex < people.length - 2 && (
          <div className="card card-bg-2" />
        )}
        {currentIndex < people.length - 1 && (
          <div className="card card-bg-1" />
        )}

        {/* Main card */}
        <div className={`card card-main ${direction ? `slide-${direction}` : ''}`}>
          <div className={`image-container ${imageLoaded ? 'loaded' : ''}`}>
            <img
              src={currentPerson.picture.large}
              alt={`${currentPerson.name.first} ${currentPerson.name.last}`}
              className="person-image"
              onLoad={() => setImageLoaded(true)}
            />
          </div>
          <div className="person-info">
            <div className="person-name">
              {currentPerson.name.first} {currentPerson.name.last}
            </div>
          </div>
        </div>
      </div>

      <div className="controls">
        <button
          className="nav-button"
          onClick={goPrev}
          disabled={currentIndex === 0}
        >
          <span className="arrow">&larr;</span>
          <span className="key-hint">Left</span>
        </button>

        <div className="counter">
          {currentIndex + 1} / {people.length}
        </div>

        <button
          className="nav-button"
          onClick={goNext}
          disabled={currentIndex === people.length - 1}
        >
          <span className="arrow">&rarr;</span>
          <span className="key-hint">Right</span>
        </button>
      </div>

      <p className="hint">Use arrow keys or buttons to navigate</p>
    </div>
  )
}

function App() {
  const [gender, setGender] = useState<Gender | null>(null)

  if (!gender) {
    return <GenderSelect onSelect={setGender} />
  }

  return <PhotoStack gender={gender} />
}

export default App
