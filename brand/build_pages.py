#!/usr/bin/env python3
# NOTE, Jan 1, 2027: the pages have been edited by hand since this first made them (Douglass film, new titles,
# accessibility fixes). Running it again would undo those edits.
"""Generate SEO landing pages for Faces of History from index.html's shared header/footer."""
import json, re, html, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = 'https://www.facesofhistory.ai'
YT = 'https://www.youtube.com/channel/UCbwmkxrd6FBKhI5WVusMVkg'
TODAY = '2026-11-28'
idx = (ROOT / 'index.html').read_text()

header = re.search(r'  <header class="site-header">.*?</header>\n', idx, re.S).group(0)
header = header.replace('href="#top"', 'href="/"').replace('href="#', 'href="/#')
footer = re.search(r'  <footer class="site-footer">.*?</footer>\n', idx, re.S).group(0)
footer = footer.replace('href="#', 'href="/#')
kid_section = re.search(r'    <section class="section kidcuts" id="kid-cuts".*?\n    </section>\n', idx, re.S).group(0)


def head(title, desc, path, image, ld):
    url = SITE + path
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{html.escape(title)}</title>
  <meta name="description" content="{html.escape(desc)}">
  <meta name="theme-color" content="#142722">
  <link rel="canonical" href="{url}">
  <meta property="og:type" content="article">
  <meta property="og:url" content="{url}">
  <meta property="og:site_name" content="Faces of History">
  <meta property="og:title" content="{html.escape(title)}">
  <meta property="og:description" content="{html.escape(desc)}">
  <meta property="og:image" content="{SITE}/assets/img/{image}">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="720">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="{html.escape(title)}">
  <meta name="twitter:description" content="{html.escape(desc)}">
  <meta name="twitter:image" content="{SITE}/assets/img/{image}">
  <link rel="icon" type="image/png" sizes="32x32" href="assets/img/mark-32.png">
  <link rel="apple-touch-icon" href="assets/img/mark-180.png">
  <link rel="preload" href="assets/fonts/playfair-display-latin-600-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="styles.css">
  <script type="application/ld+json">
  {json.dumps(ld, ensure_ascii=False)}
  </script>
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>

'''


def crumbs_ld(items):
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": SITE + p} for i, (n, p) in enumerate(items)]}


def article_ld(path, headline, desc, image, person, wiki, crumbs):
    return {"@context": "https://schema.org", "@graph": [
        {"@type": "Article", "headline": headline, "description": desc, "url": SITE + path,
         "image": f"{SITE}/assets/img/{image}", "datePublished": TODAY, "dateModified": TODAY,
         "inLanguage": "en", "isAccessibleForFree": True,
         "about": {"@type": "Person", "name": person, "sameAs": wiki},
         "author": {"@type": "Organization", "name": "Faces of History", "url": SITE + "/"},
         "publisher": {"@type": "Organization", "name": "Faces of History", "url": SITE + "/",
                       "logo": {"@type": "ImageObject", "url": f"{SITE}/assets/img/mark.jpg"}}},
        crumbs_ld(crumbs)]}


def crumbs_html(items):
    out = []
    for i, (n, p) in enumerate(items):
        if i == len(items) - 1:
            out.append(f'<li aria-current="page">{n}</li>')
        else:
            out.append(f'<li><a href="{p}">{n}</a></li>')
    return '<nav class="crumbs" aria-label="Breadcrumb"><ol>' + ''.join(out) + '</ol></nav>'


def video(vid, title, thumb, alt):
    return f'''<div class="video" data-video-id="{vid}" data-video-title="{html.escape(title)}">
            <button class="video-facade" type="button" aria-label="Play: {html.escape(title)}">
              <picture>
                <source srcset="assets/img/{thumb}.webp" type="image/webp">
                <img src="assets/img/{thumb}.jpg" width="1280" height="720" fetchpriority="high" alt="{html.escape(alt)}">
              </picture>
              <span class="play" aria-hidden="true"></span>
            </button>
            <noscript><a class="noscript-link" href="https://www.youtube.com/watch?v={vid}">Watch on YouTube</a></noscript>
          </div>'''


def still(thumb, alt):
    return f'''<picture>
            <source srcset="assets/img/{thumb}.webp" type="image/webp">
            <img class="story-still" src="assets/img/{thumb}.jpg" width="1280" height="720" fetchpriority="high" alt="{html.escape(alt)}">
          </picture>'''


def talk(key, name, short):
    return f'''<div class="talk" data-avatar="assets/img/avatar-{key}.jpg" data-character="{key}" data-name="{name}">
          <button class="talk-toggle" type="button" aria-expanded="false">
            <img class="talk-face" src="assets/img/avatar-{key}.jpg" alt="" width="56" height="56" loading="lazy">
            <span><strong>Talk with {short}</strong><small>Ask questions about his life. An AI interpretation for learning.</small></span>
          </button>
        </div>'''


def faq(items):
    return '\n'.join(f'<details class="faq"><summary>{q}</summary><p>{a}</p></details>' for q, a in items)


def facts(items):
    return '<dl class="facts">' + ''.join(f'<div><dt>{k}</dt><dd>{v}</dd></div>' for k, v in items) + '</dl>'


def timeline(items):
    return '<ol class="timeline">' + ''.join(f'<li><span class="tl-date">{d}</span> {t}</li>' for d, t in items) + '</ol>'


def sources(items):
    return '<ol class="source-list">' + ''.join(f'<li>{s}</li>' for s in items) + '</ol>'


def more(current):
    eps = [('/samuel-mudd', 'Episode 01', 'A Knock in the Night', 'Dr. Samuel A. Mudd'),
           ('/hannibal', 'Episode 02', 'The Pass', 'Hannibal crosses the Alps'),
           ('/frederick-douglass', 'Episode 03', 'Not Light, But Fire', 'The life of Frederick Douglass'),
           ('/harriet-tubman', 'Episode 04', 'Harriet Tubman', 'The Underground Railroad and the Combahee River Raid'),
           ('/kid-cuts', 'Kid Cuts', 'History for young learners', 'Short, true stories for kids and families')]
    cards = ''.join(f'<li><a href="{p}"><span class="more-num">{n}</span><strong>{t}</strong><span>{s}</span></a></li>'
                    for p, n, t, s in eps if p != current)
    return f'<nav class="more-eps" aria-labelledby="more-title"><h2 id="more-title">More from Faces of History</h2><ul>{cards}</ul></nav>'


AI_NOTE = ('<p class="note story-note">Images on this page are AI-generated editorial interpretations, not historical evidence. '
           'Our videos and AI characters can make mistakes; check important facts against the sources below. '
           'Spotted an error? <a href="mailto:mattestes523@gmail.com">Tell us</a>.</p>')


def page(path, title, desc, image, ld, crumbs, eyebrow, h1, lede, media, body):
    out = head(title, desc, path, image, ld) + header + f'''
  <main id="main">
    <article class="story">
      <div class="container story-inner">
        {crumbs_html(crumbs)}
        <p class="eyebrow">{eyebrow}</p>
        <h1>{h1}</h1>
        <p class="lede">{lede}</p>
        <div class="story-media">
          {media}
        </div>
{body}
        {AI_NOTE}
        {more(path)}
      </div>
    </article>
  </main>

''' + footer + '''
  <script src="script.js" defer></script>
</body>
</html>
'''
    (ROOT / (path.strip('/') + '.html')).write_text(out)


# ---------------------------------------------------------------- MUDD
p = '/samuel-mudd'
c = [('Home', '/'), ('Episodes', '/#episodes'), ('Dr. Samuel A. Mudd', p)]
d = ('Documentary on Dr. Samuel Mudd, the doctor who set John Wilkes Booth\'s broken leg after Lincoln\'s assassination. '
     'Story, timeline, and sources.')
page(p, 'Dr. Samuel Mudd Documentary | Faces of History', d, 'mudd-thumb.jpg',
     article_ld(p, 'A Knock in the Night: The Story of Dr. Samuel A. Mudd', d, 'mudd-thumb.jpg', 'Samuel Mudd',
                'https://en.wikipedia.org/wiki/Samuel_Mudd', c), c,
     'Episode 01 · Now playing', 'Dr. Samuel Mudd: A Knock in the Night',
     'In the early hours of April 15, 1865, a Maryland country doctor answered a knock at his door and set a stranger\'s broken leg. '
     'The patient was John Wilkes Booth, on the run after shooting President Abraham Lincoln. What did Dr. Samuel A. Mudd know, and when?',
     video('eEWUdGsmqkw', 'A Knock in the Night: The Story of Dr. Samuel A. Mudd', 'mudd-thumb',
           "Thumbnail: 'A Knock in the Night: Dr. Samuel A. Mudd', an engraved-style portrait beside a farmhouse door at night."),
     f'''
        {talk('mudd', 'Dr. Samuel A. Mudd', 'Dr. Mudd')}

        <h2>The story</h2>
        <p>Samuel Alexander Mudd was a doctor and tobacco farmer in Charles County, Maryland, south of Washington, D.C. Like many planters in that part of the state, he held people in slavery and sympathized with the Confederacy during the Civil War.</p>
        <p>On the night of April 14, 1865, John Wilkes Booth shot President Lincoln at Ford's Theatre and broke his left leg in the escape. Riding south with David Herold, Booth reached Mudd's farmhouse around 4 a.m. Mudd set and splinted the leg, arranged a pair of crutches, and let the two men rest in his home for most of the day before they rode on.</p>
        <p>Mudd had met Booth before. In late 1864 the actor visited the area, and Mudd introduced him to people in Charles County and Washington, including John Surratt. After the assassination, Mudd at first played down those meetings. Investigators found a boot cut from Booth's injured leg at his house, and Mudd was arrested.</p>
        <p>A military commission tried Mudd with seven others accused in the conspiracy. On June 30, 1865, he was found guilty. He escaped the death penalty by a single vote and was sentenced to life in prison at Fort Jefferson, a remote brick fortress in the Dry Tortugas, west of Key West, Florida.</p>
        <p>In 1867, yellow fever swept through the fort and killed its doctor. Mudd stepped in and treated the sick, including the soldiers who guarded him. Officers and men of the garrison later signed a statement praising his work. President Andrew Johnson pardoned Mudd in February 1869, and he returned to his Maryland farm, where he died in 1883.</p>
        <p>Was he an innocent doctor keeping his oath, or a willing part of Booth's plans? More than 150 years later, historians still disagree, and his conviction has never been overturned. That open question is at the heart of the episode.</p>

        <h2>Key facts</h2>
        {facts([('Born', 'December 20, 1833, Charles County, Maryland'), ('Died', 'January 10, 1883, Charles County, Maryland'),
                ('Known for', 'Treating John Wilkes Booth after the assassination of Abraham Lincoln'),
                ('Convicted', 'June 30, 1865, by a military commission; sentenced to life in prison'),
                ('Imprisoned', 'Fort Jefferson, Dry Tortugas, Florida (1865 to 1869)'),
                ('Pardoned', 'February 1869, by President Andrew Johnson')])}

        <h2>Timeline</h2>
        {timeline([('Nov.–Dec. 1864', 'Mudd meets John Wilkes Booth in Charles County and in Washington.'),
                   ('April 14, 1865', 'Booth shoots President Lincoln at Ford\'s Theatre and breaks his leg escaping.'),
                   ('April 15, 1865', 'Booth and David Herold reach Mudd\'s farm before dawn; Mudd sets the leg.'),
                   ('Late April 1865', 'Mudd is arrested and held for trial.'),
                   ('June 30, 1865', 'A military commission finds Mudd guilty and sentences him to life in prison.'),
                   ('1867', 'Yellow fever strikes Fort Jefferson; Mudd treats the sick after the post doctor dies.'),
                   ('February 1869', 'President Andrew Johnson pardons Mudd.'),
                   ('January 10, 1883', 'Mudd dies at home in Maryland.')])}

        <h2>Questions people ask</h2>
        {faq([('Did Dr. Mudd know John Wilkes Booth?', 'Yes. They met at least twice in late 1864, months before the assassination. Mudd minimized those meetings when first questioned, which badly hurt him at trial. Whether he knew about Booth\'s plans is still debated.'),
              ('Was Dr. Samuel Mudd guilty?', 'Historians disagree. Some see a doctor who treated an injured man and then panicked. Others point to his earlier meetings with Booth and argue he was involved, at least in an earlier plot to kidnap Lincoln. His family spent generations trying to clear his name, but the conviction has never been overturned.'),
              ('Where is Fort Jefferson?', 'Fort Jefferson sits on Garden Key in the Dry Tortugas, about 70 miles west of Key West, Florida. It is now part of Dry Tortugas National Park, and visitors can see the cell where Mudd was held.'),
              ('Does "your name is mud" come from Dr. Mudd?', 'No. That is a popular myth. The phrase was in print in England by the 1820s, decades before 1865. "Mud" was old slang for a fool.'),
              ('Can I visit Dr. Mudd\'s house?', 'Yes. The Dr. Samuel A. Mudd House Museum is near Waldorf, Maryland, and is run by a nonprofit society.')])}

        <h2>For young learners</h2>
        <p>Watch the <a href="/kid-cuts">Kid Cut of this story</a>: the same true history, told in plain words for kids, families, and classrooms.</p>

        <h2>Sources and further reading</h2>
        {sources(['National Park Service, <a href="https://www.nps.gov/drto/learn/historyculture/dr-samuel-mudd.htm">Dr. Samuel Mudd</a> (Dry Tortugas National Park).',
                  'Douglas O. Linder, <a href="https://famous-trials.com/lincoln/2149-mudd">Dr. Samuel A. Mudd</a>, Famous Trials, University of Missouri–Kansas City School of Law.',
                  '<a href="https://drmudd.org/">Dr. Samuel A. Mudd House Museum</a>, Waldorf, Maryland.',
                  'Smithsonian Magazine, <a href="https://www.smithsonianmag.com/history/the-real-history-behind-apple-tvs-manhunt-and-the-search-for-abraham-lincolns-killer-180983943/">The Real History Behind the Search for Abraham Lincoln\'s Killer</a>.'])}''')

# ---------------------------------------------------------------- HANNIBAL
p = '/hannibal'
c = [('Home', '/'), ('Episodes', '/#episodes'), ('Hannibal', p)]
d = ('Hannibal crossing the Alps in 218 BC: how Carthage\'s general marched an army and war elephants into Italy, '
     'and which pass he may have used.')
page(p, 'Hannibal Crossing the Alps | Faces of History', d, 'hannibal-thumb.jpg',
     article_ld(p, 'The Pass: Hannibal Crosses the Alps', d, 'hannibal-thumb.jpg', 'Hannibal',
                'https://en.wikipedia.org/wiki/Hannibal', c), c,
     'Episode 02 · Now playing', 'Hannibal Crossing the Alps: The Pass',
     'In 218 BC, the Carthaginian general Hannibal led an army of soldiers, horses, and war elephants over the Alps and into Italy, '
     'carrying the Second Punic War to Rome\'s doorstep. This episode is about the man who decided the mountains were a road.',
     video('nBJs__8dEqE', 'The Pass: Hannibal Crosses the Alps', 'hannibal-thumb',
           "Thumbnail: 'The Pass: Hannibal Crosses the Alps', an engraved-style Hannibal in a red cloak above a column of soldiers and an elephant on a snowy mountain path."),
     f'''
        <p class="note">The Alpine scenes are evocative, not a claim about the exact route. <a href="https://www.youtube.com/watch?v=nBJs__8dEqE" target="_blank" rel="noopener">Watch on YouTube</a>.</p>
        {talk('hannibal', 'Hannibal', 'Hannibal')}

        <h2>The story</h2>
        <p>Hannibal Barca was born in 247 BC into one of the leading families of Carthage, a trading power on the coast of North Africa in what is now Tunisia. His father, Hamilcar, had fought Rome in the First Punic War. Ancient writers say Hannibal swore as a boy never to be a friend to Rome.</p>
        <p>By 221 BC Hannibal commanded Carthage's army in Spain. When he besieged Saguntum, a city allied with Rome, the Second Punic War began. Instead of waiting for Rome to strike, Hannibal marched the war to Italy by land: across the Pyrenees, over the Rhône River (the elephants crossed on rafts), and up into the Alps as autumn snow began to fall.</p>
        <p>The crossing took about fifteen days. Mountain tribes ambushed the column, paths gave way, and men and animals fell to their deaths. The Greek historian Polybius says Hannibal reached Italy with about 20,000 infantry and 6,000 cavalry, far fewer than he had started with. Most of his 37 elephants died in the months that followed.</p>
        <p>What happened next stunned Rome. Hannibal won at the Trebia River in 218 BC, ambushed a Roman army at Lake Trasimene in 217 BC, and at Cannae in 216 BC surrounded and destroyed one of the largest armies Rome had ever fielded. Yet he never took the city of Rome itself.</p>
        <p>For about fifteen years Hannibal fought in Italy. When Rome invaded Africa, Carthage called him home, and in 202 BC the Roman general Scipio Africanus defeated him at Zama, ending the war. Hannibal later led Carthage's government, then fled into exile. Around 183 BC, with Rome closing in, he took poison rather than be captured.</p>

        <h2>Key facts</h2>
        {facts([('Born', '247 BC, Carthage (in modern Tunisia)'), ('Died', 'About 183 BC, Bithynia (in modern Turkey)'),
                ('Known for', 'Crossing the Alps with war elephants and his victory at Cannae'),
                ('War', 'Second Punic War, 218 to 201 BC, between Carthage and Rome'),
                ('Defeated', 'At Zama, 202 BC, by Scipio Africanus')])}

        <h2>Timeline</h2>
        {timeline([('247 BC', 'Hannibal is born in Carthage.'), ('221 BC', 'He takes command of Carthage\'s army in Spain.'),
                   ('219 BC', 'He besieges Saguntum, an ally of Rome.'),
                   ('218 BC', 'He crosses the Pyrenees, the Rhône, and the Alps, then wins at the Trebia River.'),
                   ('217 BC', 'Victory at Lake Trasimene.'), ('216 BC', 'Victory at Cannae.'),
                   ('203 BC', 'Carthage recalls him to Africa.'), ('202 BC', 'Scipio Africanus defeats him at Zama.'),
                   ('About 183 BC', 'Hannibal dies in exile.')])}

        <h2>Questions people ask</h2>
        {faq([('Which pass did Hannibal use to cross the Alps?', 'No one knows for sure. The ancient accounts by Polybius and Livy do not name a pass that can be matched with certainty to a modern map. Candidates include the Col de la Traversette, the Col du Clapier, and the Mont Cenis area. A 2016 study of soil deposits pointed to the Col de la Traversette, but the debate continues.'),
              ('How many elephants did Hannibal take over the Alps?', 'Polybius says Hannibal had 37 elephants when he crossed the Rhône. Many survived the mountains, but most died over the following winter.'),
              ('Why didn\'t Hannibal attack Rome after Cannae?', 'Historians still argue about it. He lacked siege equipment and reinforcements, and Rome\'s allies mostly stayed loyal. Livy reports that one of his officers told him, "You know how to win a victory, Hannibal, but not how to use one."'),
              ('Did Hannibal win the war?', 'No. He won famous battles in Italy, but Rome refused to surrender. Carthage lost the war after Hannibal\'s defeat at Zama in 202 BC.'),
              ('How did Hannibal die?', 'In exile, around 183 BC. Rather than be handed over to Rome, he took poison in Bithynia, in what is now Turkey.')])}

        <h2>For young learners</h2>
        <p>Watch the <a href="/kid-cuts">Kid Cut of Hannibal\'s story</a>: the same true history, told in plain words for kids, families, and classrooms.</p>

        <h2>Sources and further reading</h2>
        {sources(['Polybius, <em>The Histories</em>, Book 3 (2nd century BC), the earliest surviving account of the crossing.',
                  'Livy, <em>History of Rome</em>, Book 21 (1st century BC).',
                  'Encyclopaedia Britannica, <a href="https://www.britannica.com/biography/Hannibal-Carthaginian-general">Hannibal</a>.',
                  'World History Encyclopedia, <a href="https://www.worldhistory.org/hannibal/">Hannibal</a>.'])}''')

# ---------------------------------------------------------------- DOUGLASS
p = '/frederick-douglass'
c = [('Home', '/'), ('Episodes', '/#episodes'), ('Frederick Douglass', p)]
d = ('The life of Frederick Douglass: his 1838 escape from slavery, his books and speeches, and "What to the Slave '
     'Is the Fourth of July?"')
page(p, 'Frederick Douglass: His Life and Story | Faces of History', d, 'douglass-thumb.jpg',
     article_ld(p, 'Not Light, But Fire: The Life of Frederick Douglass', d, 'douglass-thumb.jpg', 'Frederick Douglass',
                'https://en.wikipedia.org/wiki/Frederick_Douglass', c), c,
     'Episode 03 · In production', 'Frederick Douglass: Not Light, But Fire',
     'In 1838, a young man escaped slavery in Maryland disguised as a sailor, carrying borrowed papers. He became one of the most '
     'powerful writers and speakers in American history.',
     still('douglass-thumb', 'Engraved-style portrait of Frederick Douglass beside a misty 19th-century harbor with tall ships.'),
     f'''
        <p class="note">The full episode is in production. <a href="{YT}?sub_confirmation=1" target="_blank" rel="noopener">Subscribe on YouTube</a> to see it first.</p>
        {talk('douglass', 'Frederick Douglass', 'Frederick Douglass')}

        <h2>The story</h2>
        <p>Frederick Douglass was born into slavery around February 1818 on Maryland's Eastern Shore, as Frederick Augustus Washington Bailey. He never knew his exact birthday and later chose February 14.</p>
        <p>As a boy he was sent to Baltimore. The wife of the man who enslaved him began teaching him the alphabet until her husband forbade it, saying reading would make him unfit to be a slave. Douglass took that as a road map. He traded bread with white boys in the street for reading lessons and taught himself the rest.</p>
        <p>On September 3, 1838, dressed as a sailor and carrying papers borrowed from a free Black seaman, he rode trains and a ferry north to New York. He married Anna Murray, a free woman who had helped plan his escape, settled in New Bedford, Massachusetts, and took the name Douglass.</p>
        <p>In 1841 he spoke at an antislavery meeting on Nantucket and was soon lecturing across the North. In 1845 he published <em>Narrative of the Life of Frederick Douglass, an American Slave</em>, a bestseller that also exposed him to recapture. He traveled to Ireland and Britain, where supporters bought his legal freedom in 1846. Back home he founded his own newspaper, <em>The North Star</em>, in Rochester, New York.</p>
        <p>On July 5, 1852, he asked a Rochester audience, "What, to the American slave, is your Fourth of July?" At such a time, he said, "it is not light that is needed, but fire." That line gives this episode its title.</p>
        <p>During the Civil War he recruited Black soldiers, including two of his sons, and met with President Lincoln. Afterward he served as U.S. Marshal for the District of Columbia and as U.S. minister to Haiti, and kept speaking for equal rights, including women's suffrage, until his death in 1895.</p>

        <h2>Key facts</h2>
        {facts([('Born', 'About February 1818, Talbot County, Maryland'), ('Died', 'February 20, 1895, Washington, D.C.'),
                ('Escaped slavery', 'September 3, 1838'),
                ('Famous works', '<em>Narrative of the Life of Frederick Douglass</em> (1845), <em>My Bondage and My Freedom</em> (1855), <em>Life and Times of Frederick Douglass</em> (1881)'),
                ('Famous speech', '"What to the Slave Is the Fourth of July?" (July 5, 1852)')])}

        <h2>Timeline</h2>
        {timeline([('About 1818', 'Born into slavery in Talbot County, Maryland.'), ('About 1826', 'Sent to Baltimore, where he begins learning to read.'),
                   ('September 3, 1838', 'Escapes to New York disguised as a sailor.'), ('1841', 'Speaks at an antislavery meeting on Nantucket.'),
                   ('1845', 'Publishes his <em>Narrative</em>; travels to Ireland and Britain.'), ('1846', 'British supporters purchase his freedom.'),
                   ('1847', 'Founds <em>The North Star</em> in Rochester, New York.'), ('July 5, 1852', 'Gives his Fourth of July speech.'),
                   ('1863', 'Recruits Black soldiers for the Union and meets President Lincoln.'), ('1889–1891', 'Serves as U.S. minister to Haiti.'),
                   ('February 20, 1895', 'Dies at his home, Cedar Hill, in Washington, D.C.')])}

        <h2>Questions people ask</h2>
        {faq([('How did Frederick Douglass escape slavery?', 'On September 3, 1838, he dressed as a sailor and used papers borrowed from a free Black seaman to travel by train and boat from Baltimore to New York. Anna Murray, who became his wife, helped him plan the escape.'),
              ('How did Frederick Douglass learn to read?', 'He began learning the alphabet in Baltimore until he was forbidden. He then traded bread with white boys for lessons, copied letters he saw, and taught himself from books such as <em>The Columbian Orator</em>.'),
              ('What does "it is not light that is needed, but fire" mean?', 'It comes from his 1852 Fourth of July speech. Douglass argued that calm explanation (light) was not enough to end slavery; the nation needed to be stirred and shaken (fire).'),
              ('What books did Frederick Douglass write?', 'Three autobiographies: <em>Narrative of the Life of Frederick Douglass, an American Slave</em> (1845), <em>My Bondage and My Freedom</em> (1855), and <em>Life and Times of Frederick Douglass</em> (1881, expanded 1892).'),
              ('Where can I visit Frederick Douglass\'s home?', 'Cedar Hill, his home in the Anacostia neighborhood of Washington, D.C., is the Frederick Douglass National Historic Site, run by the National Park Service.')])}

        <h2>For young learners</h2>
        <p>A <a href="/kid-cuts">Kid Cut of Frederick Douglass\'s story</a> is coming soon. You can already talk with a kid-friendly Frederick Douglass on our Kid Cuts page.</p>

        <h2>Sources and further reading</h2>
        {sources(['Frederick Douglass, <a href="https://www.gutenberg.org/ebooks/23"><em>Narrative of the Life of Frederick Douglass, an American Slave</em></a> (1845), free at Project Gutenberg.',
                  'Library of Congress, <a href="https://www.loc.gov/collections/frederick-douglass-papers/">Frederick Douglass Papers</a>.',
                  'National Park Service, <a href="https://www.nps.gov/frdo/">Frederick Douglass National Historic Site</a>.',
                  'David W. Blight, <em>Frederick Douglass: Prophet of Freedom</em> (Simon &amp; Schuster, 2018), winner of the Pulitzer Prize for History.'])}''')

# ---------------------------------------------------------------- TUBMAN
p = '/harriet-tubman'
c = [('Home', '/'), ('Episodes', '/#episodes'), ('Harriet Tubman', p)]
d = ('Harriet Tubman documentary: her 1849 escape, the Underground Railroad, and the 1863 Combahee River Raid that freed '
     'more than 700 people.')
page(p, 'Harriet Tubman Documentary | Faces of History', d, 'tubman-thumb.jpg',
     article_ld(p, 'Harriet Tubman: The Underground Railroad and the Combahee River Raid', d, 'tubman-thumb.jpg', 'Harriet Tubman',
                'https://en.wikipedia.org/wiki/Harriet_Tubman', c), c,
     'Episode 04 · Now playing', 'Harriet Tubman: The Woman They Called Moses',
     'In 1849, Harriet Tubman escaped slavery in Maryland alone. Then she went back, again and again, to lead others out. '
     'During the Civil War she helped guide a Union raid that freed more than 700 people in a single night.',
     video('hG4Few49ZX0', 'Harriet Tubman', 'tubman-thumb',
           "Thumbnail: 'Harriet Tubman', an engraved-style portrait of Harriet Tubman beside the words The Underground Railroad and the Combahee River Raid."),
     f"""
        {talk('tubman', 'Harriet Tubman', 'Harriet Tubman').replace('his life', 'her life')}

        <h2>The story</h2>
        <p>Harriet Tubman was born into slavery around 1822 in Dorchester County, on Maryland's Eastern Shore, and was named Araminta Ross. Several of her sisters were sold away from the family. As a young person she was struck in the head by a heavy weight thrown at someone else, and for the rest of her life she had headaches, sudden sleeping spells, and vivid dreams she understood through her strong faith.</p>
        <p>Around 1844 she married John Tubman, a free Black man, and took the name Harriet. In 1849, fearing she would be sold, she escaped alone, traveling at night to Philadelphia and freedom.</p>
        <p>She did not stay safe for long. Over about the next ten years she returned to Maryland roughly thirteen times and led about seventy people to freedom, including members of her own family, and gave directions to dozens more. After the Fugitive Slave Act of 1850 made the free states dangerous, she guided people all the way to St. Catharines, in Canada. People called her "Moses." She is reported to have said, "I never ran my train off the track and I never lost a passenger."</p>
        <p>During the Civil War she worked for the Union Army in South Carolina as a nurse, scout, and spy. On June 2, 1863, she helped guide Union gunboats up the Combahee River in a raid that freed more than 700 enslaved people. She was one of the first women known to help lead an armed military operation in American history.</p>
        <p>After the war she settled in Auburn, New York. She cared for family and elderly people, spoke for women's right to vote, and opened a home for aged and poor African Americans. She died in Auburn on March 10, 1913.</p>
        <p>Tubman could not read or write, so much of her story was written down by others, from her own telling. Historians have since worked to separate the record from the legends that grew around her, such as claims that she rescued hundreds of people herself.</p>

        <h2>Key facts</h2>
        {facts([('Born', 'About 1822, Dorchester County, Maryland, as Araminta Ross'), ('Died', 'March 10, 1913, Auburn, New York'),
                ('Escaped slavery', '1849, to Philadelphia'),
                ('Underground Railroad', 'About 13 trips; about 70 people guided to freedom'),
                ('Combahee River Raid', 'June 2, 1863, South Carolina; more than 700 people freed')])}

        <h2>Timeline</h2>
        {timeline([('About 1822', 'Born into slavery in Dorchester County, Maryland.'),
                   ('About 1844', 'Marries John Tubman and takes the name Harriet.'),
                   ('1849', 'Escapes alone to Philadelphia.'),
                   ('1850', 'The Fugitive Slave Act passes; she begins guiding people to Canada.'),
                   ('1850–1860', 'Makes about thirteen trips back to Maryland.'),
                   ('June 2, 1863', 'Helps guide the Combahee River Raid, freeing more than 700 people.'),
                   ('1869', 'Marries Nelson Davis in Auburn, New York.'),
                   ('1908', 'Her home for aged and poor African Americans opens in Auburn.'),
                   ('March 10, 1913', 'Dies in Auburn, New York.')])}

        <h2>Questions people ask</h2>
        {faq([('How many people did Harriet Tubman free?', 'On the Underground Railroad, she guided about seventy people to freedom on roughly thirteen trips, according to historian Kate Clifford Larson, and gave instructions to about seventy more who escaped on their own. The Combahee River Raid she helped lead in 1863 freed more than 700 people. Older claims of 300 rescues on the Underground Railroad are not supported by the record.'),
              ('Why was Harriet Tubman called Moses?', 'Like Moses in the Bible, who led his people out of slavery in Egypt, she led enslaved people out of the South to freedom. The name was used in her lifetime and in an 1886 book about her, <em>Harriet, the Moses of Her People</em>.'),
              ('What was the Combahee River Raid?', 'On June 2, 1863, Union gunboats carrying Black soldiers sailed up the Combahee River in South Carolina, guided in part by Tubman\'s scouting. They destroyed Confederate supplies and carried more than 700 enslaved people to freedom.'),
              ('Did Harriet Tubman ever get caught?', 'No. She was never captured, and none of the people she guided were caught, though there was a reward for her capture.'),
              ('Where can I learn more in person?', 'Visit the Harriet Tubman Underground Railroad National Historical Park in Dorchester County, Maryland, or the Harriet Tubman National Historical Park in Auburn, New York.')])}

        <h2>For young learners</h2>
        <p>Watch the <a href="/kid-cuts">Kid Cut of Harriet Tubman\'s story</a>, and talk with a kid-friendly Harriet Tubman on our Kid Cuts page.</p>

        <h2>Sources and further reading</h2>
        {sources(['National Park Service, <a href="https://www.nps.gov/hatu/">Harriet Tubman National Historical Park</a>, Auburn, New York.',
                  'National Park Service, <a href="https://www.nps.gov/hart/">Harriet Tubman Underground Railroad National Historical Park</a>, Maryland.',
                  'Kate Clifford Larson, <em>Bound for the Promised Land: Harriet Tubman, Portrait of an American Hero</em> (Ballantine, 2004).',
                  'Sarah H. Bradford, <em>Scenes in the Life of Harriet Tubman</em> (1869) and <em>Harriet, the Moses of Her People</em> (1886), written from Tubman\'s own accounts.'])}""")

# ---------------------------------------------------------------- KID CUTS
p = '/kid-cuts'
c = [('Home', '/'), ('Kid Cuts', p)]
d = ('Short, true history videos for kids ages 7 to 12, families, and classrooms, plus a kid-safe chat where children '
     'pick from ready-made questions.')
ld = {"@context": "https://schema.org", "@graph": [
    {"@type": "CollectionPage", "name": "Faces of History Kid Cuts", "description": d, "url": SITE + p,
     "inLanguage": "en", "isAccessibleForFree": True, "educationalLevel": "Elementary and middle school",
     "audience": {"@type": "EducationalAudience", "educationalRole": "student"},
     "isPartOf": {"@type": "WebSite", "name": "Faces of History", "url": SITE + "/"}},
    crumbs_ld(c)]}
ks = kid_section.replace('<h2 id="kidcuts-title">Kid Cuts</h2>',
                         '<h1 id="kidcuts-title">Kid Cuts: History Videos for Kids</h1>')
ks = ks.replace('<p class="eyebrow">For young learners</p>',
                '<nav class="crumbs kc-crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li aria-current="page">Kid Cuts</li></ol></nav>\n          <p class="eyebrow">For young learners</p>')
ks = ks.replace('        </header>\n', '        </header>\n        <h2 class="sr-only">Kid Cut episodes</h2>\n', 1)
grown = f'''
    <section class="section story-grownups" aria-labelledby="grownups-title">
      <div class="container story-inner">
        <h2 id="grownups-title">For parents and teachers</h2>
        <p>Kid Cuts are written for children about 7 to 12 years old. Each one takes a real person from history and tells one true story, in plain words, without graphic detail. They work well for family viewing, homeschool, and the classroom.</p>
        <h3>Questions grown-ups ask</h3>
        {faq([('Is the Kid Cuts chat safe for children?', 'Children cannot type in the Kid Cuts chat. They choose from ready-made questions we wrote and reviewed, so nothing a child types is collected. The characters only talk about their own lives and times. We do not save chats.'),
              ('Are the pictures real?', 'No. The pictures are AI-generated artwork, made to help children imagine the past. They are not photographs or portraits from the time. We say so in every video.'),
              ('How accurate are Kid Cuts?', 'Each Kid Cut follows the same research and sources as the full episode, and a person checks the script before it is published. AI can still make mistakes; if you spot one, please <a href="mailto:mattestes523@gmail.com">tell us</a>.'),
              ('How long is a Kid Cut?', 'About 10 to 15 minutes, which fits a class period opener or a family watch.'),
              ('Where can I watch?', f'Right here, or on our <a href="{YT}" target="_blank" rel="noopener">YouTube channel</a>.')])}
        <p>Want the full story for older students? See the documentary pages for <a href="/samuel-mudd">Dr. Samuel Mudd</a>, <a href="/hannibal">Hannibal</a>, <a href="/frederick-douglass">Frederick Douglass</a>, and <a href="/harriet-tubman">Harriet Tubman</a>.</p>
      </div>
    </section>
'''
out = head('History Videos for Kids | Faces of History Kid Cuts', d, p, 'mudd-kidcut-thumb.jpg', ld) + header + \
      '\n  <main id="main" class="kc-page">\n' + ks + grown + '  </main>\n\n' + footer + \
      '\n  <script src="script.js" defer></script>\n</body>\n</html>\n'
(ROOT / 'kid-cuts.html').write_text(out)
print('ok')
