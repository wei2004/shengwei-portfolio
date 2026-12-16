import { byId, cardSrc, competitionStats, experience, featuredWorks, highlights, homeRecord, isStatusLabel, isTopAward, profile, stats, upcoming } from "../data";
import type { Project } from "../data";
import { ArrowIcon, FactIcon, InternalLink, WorkTitle } from "../components/Icons";

function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="wrap hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">{profile.focus}</p>
          <h1 id="hero-title">{profile.name}<span>{profile.englishName}</span></h1>
          <p className="hero-statement">{profile.statement.map(s => <span key={s}>{s}</span>)}</p>
          <p className="hero-intro">{profile.homeIntro}</p>
          <div className="actions">
            <a className="button" href="#work">看代表作</a>
            <a className="text-link" href={profile.resumePdf} download>下載履歷 PDF</a>
          </div>
        </div>
        <aside className="hero-side">
          <img src={profile.portrait.src} alt={profile.portrait.alt} width={profile.portrait.width} height={profile.portrait.height} fetchPriority="high" />
          <dl>
            <div><dt><FactIcon kind="school" />就讀</dt><dd>北科經營管理系大四</dd></div>
            <div><dt><FactIcon kind="work" />工作</dt><dd>國大會計師事務所工讀與實習</dd></div>
            <div><dt><FactIcon kind="aim" />方向</dt><dd>商業分析、消費者研究、AI 實作</dd></div>
            <div><dt><FactIcon kind="law" />學程</dt><dd>科技法律學程（修習中）</dd></div>
          </dl>
        </aside>
      </div>
    </section>
  );
}

/** The five highlights, straight after the opening; every other award is one click away on /work. */
function AwardBand() {
  return (
    <section className="award-band" aria-labelledby="awards-title">
      <div className="wrap">
        <header>
          <h2 id="awards-title">重點獎項</h2>
          <ul>{stats.map(s => <li key={s.label}><strong>{s.value}</strong> {s.label}</li>)}</ul>
          <a className="band-all" href="/work#record">看全部 {competitionStats.awards} 項獎</a>
        </header>
        <ol className="band-highlights">
          {highlights.map(h => {
            const p = byId(h.id);
            return (
              <li key={h.id} className={isTopAward(h.result) ? "is-first" : undefined}>
                <a href={"/projects/" + p.id}>
                  <strong>{h.result}</strong>
                  <span className="band-event">{h.event}</span>
                  <small>{h.scale}</small>
                  <span className="band-work">{p.title}<time>{p.date.slice(0, 7)}</time></span>
                </a>
              </li>
            );
          })}
        </ol>
        {upcoming.length > 0 && (
          <p className="band-upcoming"><strong>進行中</strong>{upcoming.map(u => u.short + "（" + u.stage + "）").join("、")}</p>
        )}
      </div>
    </section>
  );
}

export function WorkCard({ project: p, eager, showRole = true }: { project: Project; eager?: boolean; showRole?: boolean }) {
  const cover = p.cover;
  const awards = p.awards.filter(a => a !== p.companion?.award);
  // Event first, then the result, then the work: a reader should know which competition before the work name.
  const event = p.category === "個人專案" || p.category === "研究專題" ? p.category : homeRecord.find(r => r.id === p.id)?.event ?? p.event;
  return (
    <article>
      <div className="work-cover">
        <img src={cardSrc(cover)} alt="" width={cover.width} height={cover.height} loading={eager ? "eager" : "lazy"} decoding="async" />
      </div>
      <div className="work-text">
        <p className="work-event">{event}</p>
        <span className="work-awards">{awards.map(a => <span className={"award" + (isStatusLabel(a) ? " award-status" : "")} key={a}>{a}</span>)}</span>
        {/* The title link covers the whole card. */}
        <h3><a href={"/projects/" + p.id}><WorkTitle>{p.title}</WorkTitle></a></h3>
        <p className="work-tagline">{p.tagline}</p>
        {showRole && <p className="work-role"><span>我負責</span>{p.roleTags.slice(0, 3).map(t => <em className="role-tag" key={t}>{t}</em>)}</p>}
        <span className="text-link" aria-hidden="true">看完整案例<ArrowIcon /></span>
      </div>
    </article>
  );
}

function Work() {
  return (
    <section className="section wrap" id="work" aria-labelledby="work-title">
      <header className="section-head">
        <p className="eyebrow">代表作</p>
        <h2 id="work-title">我實際做了什麼</h2>
        <p>AI 企業創新實戰營是個人賽，其他獎項都是團隊成果。</p>
      </header>
      <div className="work-grid">{featuredWorks().map(p => <WorkCard key={p.id} project={p} />)}</div>
      <div className="work-all"><InternalLink href="/work">看全部作品</InternalLink></div>
    </section>
  );
}

/** Every competition with its result and my part; first places stand out. Lives on /work. */
export function RecordTable() {
  return (
    <section className="section wrap" id="record" aria-labelledby="record-title">
      <header className="section-head">
        <p className="eyebrow">競賽紀錄</p>
        <h2 id="record-title">每場比賽，我負責什麼</h2>
      </header>
      <table className="record-table">
        <thead>
          <tr><th scope="col">比賽與作品</th><th scope="col">類別與日期</th><th scope="col">成果</th><th scope="col">我負責</th></tr>
        </thead>
        <tbody>
          {homeRecord.map(r => {
            const p = r.id ? byId(r.id) : undefined;
            const cover = r.cover ?? p?.cover;
            const first = isTopAward(r.result);
            return (
              <tr key={r.work + r.date} className={first ? "is-first" : undefined}>
                <td>
                  <div className="record-work">
                    {cover ? <img src={cardSrc(cover)} alt="" width={cover.width} height={cover.height} loading="lazy" decoding="async" /> : <span className={"record-noimg" + (first ? " is-top" : "")} aria-hidden="true">{r.result}</span>}
                    <div>{r.href ? <a href={r.href}>{r.event}</a> : <strong>{r.event}</strong>}{r.host && <span>{r.host}</span>}<span className="record-entry">作品：{r.work}</span></div>
                  </div>
                </td>
                <td><span className="tag">{p?.category ?? r.category}</span><span className="record-date">{r.date}</span></td>
                <td><span className={"award" + (first ? " award-solid" : "")}>{r.result}</span>{r.solo && <span className="record-solo">個人賽</span>}{r.scale && <span className="record-scale">{r.scale}</span>}</td>
                <td>{r.role}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

/** The job, on its own: the heading talks about the firm, so nothing else sits under it. */
function Job() {
  return (
    <section className="section wrap" aria-labelledby="job-title">
      <header className="section-head">
        <p className="eyebrow">工作</p>
        <h2 id="job-title">兩年的帳務實務，練出對數字的耐心</h2>
      </header>
      <div className="home-firm">
        <div>
          <p className="exp-period">2024.07 起・國大會計師事務所・工讀與實習</p>
          <h3>一間營建業公司的帳，從傳票到日記帳由我一手包辦</h3>
          <p>整理傳票、登打、營業稅 401 申報、過帳、沖帳到印日記帳都自己做；並和 AI 協作寫腳本，處理立票據與沖帳。</p>
          <InternalLink href="/about">看完整工作內容</InternalLink>
        </div>
        <p className="home-firm-stat"><strong>800+ 張</strong><span>每期（兩個月）三聯式發票</span></p>
      </div>
    </section>
  );
}

/** Research and side projects, one line each and no photos, so they read as a list rather than more cards. */
function Projects() {
  const rows = experience.filter(e => e.onHome && e.title !== "國大會計師事務所");
  return (
    <section className="section wrap" aria-labelledby="projects-title">
      <header className="section-head">
        <p className="eyebrow">研究與專案</p>
        <h2 id="projects-title">比賽之外，我還做過的事</h2>
      </header>
      <ul className="project-rows">
        {rows.map(e => (
          <li key={e.title}>
            <p className="exp-period">{e.period}</p>
            <div>
              <h3>{e.title}</h3>
              <p className="exp-role">{e.role}</p>
            </div>
            <p className="project-point">{e.points[0]}</p>
            {e.href ? <InternalLink href={e.href}>{"linkLabel" in e && e.linkLabel ? e.linkLabel : "看專題內容"}</InternalLink> : <span />}
          </li>
        ))}
      </ul>
      <InternalLink href="/about">看完整經歷與證照</InternalLink>
    </section>
  );
}

export function Home() {
  return (
    <>
      <Hero />
      <AwardBand />
      <Work />
      <Job />
      <Projects />
    </>
  );
}
