import "./About.css";
import PageHero from "../../components/page-hero/PageHero";
import SectionHeading from "../../components/section-heading/SectionHeading";
import CtaBand from "../../components/cta-band/CtaBand";
import ButtonLink from "../../components/button/ButtonLink";
import SmartImage from "../../components/smart-image/SmartImage";
import Editable from "../../components/editable/Editable";
import Mark from "../../components/brand/Mark";
import images from "../../images";
import site from "../../site";

const About = () => {
    return (
        <main id="about" className="page">
            <PageHero
                eyebrow={<Editable k="about.eyebrow">About</Editable>}
                title={<Editable k="about.title">One person who knows your site inside and out</Editable>} />

            <section className="content-section">
                <div className="inner about-intro">
                    <div className="about-photo">
                        <SmartImage src={images.portrait} editKey="about.photo" alt="Carter Threatt" />
                        <span className="about-photo-mark"><Mark size={56} /></span>
                    </div>
                    <div>
                        <h2><Editable k="about.hello">Hi, I’m Carter.</Editable></h2>
                        <Editable k="about.story" rich className="prose">
                            <p>I build websites, portals and web apps for organizations that need more than a pretty homepage, and I make sure the people who run them can actually run them.</p>
                            <p>I grew up in Rock Hill, South Carolina, and I’m studying Computer Information Systems at the University of South Carolina. Before I ever built a site for a client, I was the person inside organizations who handled the technology: I run the tech for two nonprofit foundations, help manage my family’s property businesses, and worked as a staff assistant in a congressional office in Washington.</p>
                            <p>That’s why every site I build comes with its own admin. I’ve been the volunteer fighting a page builder at midnight before an event. I’d rather hand you the keys.</p>
                        </Editable>
                        <ul className="about-facts">
                            <li><span>Based in</span><b>{site.area}</b></li>
                            <li><span>Studying</span><b>Computer Information Systems, University of South Carolina</b></li>
                            <li><span>Works with</span><b>Nonprofits, foundations and small businesses</b></li>
                        </ul>
                    </div>
                </div>
            </section>

            <section className="content-section content-section-alt">
                <div className="inner">
                    <SectionHeading title={<Editable k="about.values-title">How I work</Editable>} />
                    <div className="about-values">
                        <div>
                            <span>01</span>
                            <h3><Editable k="about.value-1-title">Nothing hidden</Editable></h3>
                            <Editable k="about.value-1-text" as="p">If your site does something, you can see it and change it in the admin. No mystery settings, no surprise fees.</Editable>
                        </div>
                        <div>
                            <span>02</span>
                            <h3><Editable k="about.value-2-title">Plain English</Editable></h3>
                            <Editable k="about.value-2-text" as="p">You’ll always know what I’m building, why, and what it costs, without needing to learn the vocabulary.</Editable>
                        </div>
                        <div>
                            <span>03</span>
                            <h3><Editable k="about.value-3-title">Start to finish</Editable></h3>
                            <Editable k="about.value-3-text" as="p">The person on the intro call is the person who designs it, builds it, launches it and answers when you need a change.</Editable>
                        </div>
                        <div>
                            <span>04</span>
                            <h3><Editable k="about.value-4-title">Built to last</Editable></h3>
                            <Editable k="about.value-4-text" as="p">Clean code, good documentation and your own accounts, so your site outlives any one volunteer, staff member or developer.</Editable>
                        </div>
                    </div>
                </div>
            </section>

            <CtaBand title={<Editable k="about.cta-title">Let’s talk about your site.</Editable>} text={<Editable k="about.cta-text">The intro call is free, and I’ll tell you honestly if I’m not the right fit.</Editable>}>
                <ButtonLink to="/start" text="Start a project" kind="white" />
                <ButtonLink to="/work" text="See the work" kind="light" />
            </CtaBand>
        </main>
    );
};

export default About;
