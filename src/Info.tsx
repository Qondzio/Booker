import './styles/info.css'
import TimeImage from './assets/time.png'
import ServiceImage from './assets/service.png'
import ExperienceImage from './assets/experience.png'
import AppointmentImage from './assets/appointment.png'

function Info(){
    return(
        <div className="info">
            <h2>How it works!</h2>
            <h5>Discover, book, and enjoy your appointments effortlessly with our user-friendly Booker website.</h5>
            <div className='info-section'>
                <img src={ServiceImage} alt="service-image" />
                <span>
                    <h5>
                        Find Your Service
                    </h5>
                    <p>
                        Explore a wide range of services and discover the perfect professional to meet your needs.
                    </p>
                </span>
            </div>
            <div className='info-section'>
                <span>
                    <h5>
                        Choose your time
                    </h5>
                    <p>
                        Browse available dates and time slots to find an appointment that fits your schedule.
                    </p>
                </span>
                <img src={TimeImage} alt="time-image" />
            </div>
            <div className='info-section'>
                <img src={AppointmentImage} alt="time-image" />
                <span>
                    <h5>
                        Book Your Appointment
                    </h5>
                    <p>
                        Confirm your booking in just a few clicks and receive instant appointment confirmation.
                    </p>
                </span>
            </div>
            <div className='info-section'>
                <span>
                    <h5>
                        Enjoy Your Experience
                    </h5>
                    <p>
                        Show up, enjoy your selected service, and leave the rest to us!
                    </p>
                </span>
                <img src={ExperienceImage} alt="time-image" />
            </div>
        </div>
    )
}

export default Info