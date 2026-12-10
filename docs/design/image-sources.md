# Image sources

One row per image the live site serves. Started 2026-12-08 in the design-review fix step (imagery review M10). Record every new image here before it ships: file, source (AI tool and model, photographer, or Wikimedia page), prompt and settings, date, license or rights note, where it's used, and whether it may be presented as a real place.

- "unknown" means nobody recorded it. Fill it in when found; don't guess.
- AI images are never captioned as Summit's office, staff or a real city.
- Responsive WebP sizes (`-480`, `-800`, `-1200`, `-1536`, `-1600` suffixes) are resized copies of the file in the same row, made with `node tools/images/responsive.mjs --widths ... <file>` (local headless Chrome, WebP q0.72; summit-foothills q0.68). The `newsletter-foothills-*`, `summit-brick-900/-1400` and city `-1120` files (2026-12-09) are smaller copies made the same way. They carry the same source and license.
- Font and video rights are tracked in `docs/handoff/asset-manifest.csv` and `docs/launch-plan.md`.

## Photos and illustrations

| File | Source | Prompt / settings | Date | License or rights | Where used | May be presented as a real place? |
|---|---|---|---|---|---|---|
| dist/images/city-tour.webp (+ -480/-800/-1200/-1536) | AI-generated (tool and model not recorded); homepage hero family | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 2 page(s): /first-time-buyers/, / | No |
| dist/images/summit-foothills.webp (+ -800/-1200/-1536, and newsletter-foothills-800/-1200/-1536.webp) | AI-generated (tool and model not recorded) | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 1 page(s): / (newsletter band, newsletter-foothills files) | No |
| dist/images/layton-neighborhood.webp (+ -800/-1600) | https://commons.wikimedia.org/wiki/File:Free_creative_commons_suburban_middle_class_neighborhood_in_Layton,_Utah_(9394736640).jpg, by D Sharon Pruitt | n/a (photo, resized and cropped) | unknown | CC BY 2.0: credit, title and license link required wherever it shows | 2 page(s): /home-plan/ (caption), / (credits under the city row) | Yes: a Layton neighborhood, not a named street |
| dist/images/summit-quote-review.webp | AI-generated (tool and model not recorded) | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 1 page(s): /quote-review/ | No |
| dist/images/quote-table.webp | AI-generated (tool and model not recorded) | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | not referenced | No |
| dist/images/share/summit-share.jpg | AI-generated (tool and model not recorded); share card | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 153 page(s): /about/, /about-us/team/ and 151 more | No |
| dist/images/video-thumbs/buying-your-first-home.jpg (+ -480/-800/-1200.webp) | AI-generated (tool and model not recorded); video thumbnail | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 1 page(s): / | No |
| dist/images/video-thumbs/buying-your-next-home.jpg (+ -480/-800/-1200.webp) | AI-generated (tool and model not recorded); video thumbnail | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 1 page(s): / | No |
| dist/images/video-thumbs/financing-an-investment-property.jpg (+ -480/-800/-1200.webp) | AI-generated (tool and model not recorded); video thumbnail | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 1 page(s): / | No |
| dist/images/video-thumbs/how-credit-affects-your-mortgage.jpg (+ -480/-800/-1200.webp) | AI-generated (tool and model not recorded); video thumbnail | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 1 page(s): / | No |
| dist/images/video-thumbs/meet-alan-blood.jpg (+ -480/-800/-1200.webp) | AI-generated (tool and model not recorded); video thumbnail | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 1 page(s): /team_member/alan-blood/ | No |
| dist/images/video-thumbs/refinancing.jpg (+ -480/-800/-1200.webp) | AI-generated (tool and model not recorded); video thumbnail | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 1 page(s): / | No |
| dist/images/video-thumbs/reverse-mortgages.jpg (+ -480/-800/-1200.webp) | AI-generated (tool and model not recorded); video thumbnail | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 1 page(s): / | No |
| dist/images/summit-brick.webp (+ -900/-1400) | unknown | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | CSS: /summit-homepage.css (-1400), /summit-system.css (-900, phones). The full-size file is the master and isn’t loaded | No |
| dist/media/home-budget-overview.webp | Poster for the home budget walkthrough video (source not recorded) | unknown | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | 1 page(s): /buyer-resources/ | No |
| dist/favicon.svg, dist/favicon.ico, dist/apple-touch-icon.png | Mountain and house mark cut from dist/images/summit-logo.svg | n/a | 2026-12-09 | Summit logo | Browser tab and phone home-screen icon | n/a |

## Staff photos

Real photos of Summit staff. Never replace with AI faces (imagery review M5).

| File | Source | Prompt / settings | Date | License or rights | Where used | May be presented as a real place? |
|---|---|---|---|---|---|---|
| dist/images/team-alan.webp | Summit staff photo (photographer not recorded) | n/a | unknown | Summit-owned or licensed: confirm with Alan | 3 page(s): /about-us/team/, /, /team_member/alan-blood/ | n/a (person) |
| dist/images/team-dillan.webp | Summit staff photo (photographer not recorded) | n/a | unknown | Summit-owned or licensed: confirm with Alan | 3 page(s): /about-us/team/, /, /team_member/dillan-lewis/ | n/a (person) |
| dist/images/team-ridge.webp | Summit staff photo (photographer not recorded) | n/a | unknown | Summit-owned or licensed: confirm with Alan | 3 page(s): /about-us/team/, /, /team_member/ridge-lewis/ | n/a (person) |
| dist/images/team/brayden-chilcote.webp | Summit staff photo (photographer not recorded) | n/a | unknown | Summit-owned or licensed: confirm with Alan | 3 page(s): /about-us/team/, /, /team_member/brayden-chilcote/ | n/a (person) |
| dist/images/team/dane-langpap.webp | Summit staff photo (photographer not recorded) | n/a | unknown | Summit-owned or licensed: confirm with Alan | 3 page(s): /about-us/team/, /, /team_member/dane-langpap/ | n/a (person) |
| dist/images/team/daniel-bui.webp | Summit staff photo (photographer not recorded) | n/a | unknown | Summit-owned or licensed: confirm with Alan | 3 page(s): /about-us/team/, /, /team_member/daniel-bui/ | n/a (person) |
| dist/images/team/hunter-roybal.webp | Summit staff photo (photographer not recorded) | n/a | unknown | Summit-owned or licensed: confirm with Alan | 3 page(s): /about-us/team/, /, /team_member/hunter-roybal/ | n/a (person) |
| dist/images/team/jill-hardman.webp | Summit staff photo (photographer not recorded) | n/a | unknown | Summit-owned or licensed: confirm with Alan | 3 page(s): /about-us/team/, /, /team_member/jill-hardman/ | n/a (person) |
| dist/images/team/mckenzie-fredrickson.webp | Summit staff photo (photographer not recorded) | n/a | unknown | Summit-owned or licensed: confirm with Alan | 3 page(s): /about-us/team/, /, /team_member/mckenzie-fredrickson/ | n/a (person) |

## Textures

Stand-ins cropped from the office reference boards. Alan confirmed the image rights (docs/alan-decisions.md), so they can stay until office-shoot photos replace them.

| File | Source | Prompt / settings | Date | License or rights | Where used | May be presented as a real place? |
|---|---|---|---|---|---|---|
| dist/images/textures/brick.webp | Crop of an office reference board | n/a | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | CSS/JS: /summit-modern-system.css | No |
| dist/images/textures/charcoal.webp | Crop of an office reference board | n/a | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | CSS/JS: /summit-modern-system.css | No |
| dist/images/textures/concrete.webp | Crop of an office reference board | n/a | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | CSS/JS: /summit-modern-system.css | No |
| dist/images/textures/contours.webp | Crop of an office reference board | n/a | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | not referenced | No |
| dist/images/textures/honey-oak.webp | Crop of an office reference board | n/a | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | CSS/JS: /summit-modern-system.css | No |
| dist/images/textures/leather.webp | Crop of an office reference board | n/a | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | not referenced | No |
| dist/images/textures/limestone.webp | Crop of an office reference board | n/a | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | not referenced | No |
| dist/images/textures/oak-slats.webp | Crop of an office reference board | n/a | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | not referenced | No |
| dist/images/textures/oatmeal.webp | Crop of an office reference board | n/a | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | not referenced | No |
| dist/images/textures/plaster.webp | Crop of an office reference board | n/a | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | not referenced | No |
| dist/images/textures/timber.webp | Crop of an office reference board | n/a | unknown | Confirmed valid by Alan (docs/alan-decisions.md, "Image rights are valid") | not referenced | No |

## City photos

From `content/city-photos.json` (Wikimedia Commons). Each has `-480`, `-800` and `-1200` WebP copies; nine whose `-1200` was over 150 KB also have a smaller `-1120` (Box Elder County, Kaysville, Logan, Ogden Valley, Perry, Pleasant View, Providence, Weber County, Woods Cross). Credits show on the city page and, for Ogden, Brigham City and Logan, under the homepage city row. These are real places, so they may be captioned with the city name.

| File | Source | Title | Author | License | Where used | May be presented as a real place? |
|---|---|---|---|---|---|---|
| dist/images/cities/bountiful.jpg | https://commons.wikimedia.org/wiki/File:PXL_20250914_215112073~3.jpg | File:PXL 20250914 215112073~3.jpg | Boluotou18 | CC0 | 1 page(s): /utah/bountiful/ | Yes: bountiful |
| dist/images/cities/centerville.jpg | https://commons.wikimedia.org/wiki/File:PXL_20250914_215630362~4.jpg | File:PXL 20250914 215630362~4.jpg | Boluotou18 | CC0 | 1 page(s): /utah/centerville/ | Yes: centerville |
| dist/images/cities/clearfield.jpg | https://commons.wikimedia.org/wiki/File:Clearfield_Utah_City_Center.jpg | File:Clearfield Utah City Center.jpg | Ntsimp | Public domain | 1 page(s): /utah/clearfield/ | Yes: clearfield |
| dist/images/cities/clinton.jpg | https://commons.wikimedia.org/wiki/File:Clinton_Utah_City_Hall.jpeg | File:Clinton Utah City Hall.jpeg | Ntsimp | Public domain | 1 page(s): /utah/clinton/ | Yes: clinton |
| dist/images/cities/farmington.jpg | https://commons.wikimedia.org/wiki/File:Farmington_Utah_New_City_Hall.jpeg | File:Farmington Utah New City Hall.jpeg | Ntsimp | CC0 | 1 page(s): /utah/farmington/ | Yes: farmington |
| dist/images/cities/fruit-heights.jpg | https://commons.wikimedia.org/wiki/File:Fruit_Heights_Utah_City_Hall.jpeg | File:Fruit Heights Utah City Hall.jpeg | Ntsimp | Public domain | 1 page(s): /utah/fruit-heights/ | Yes: fruit heights |
| dist/images/cities/kaysville.jpg | https://commons.wikimedia.org/wiki/File:KaysvilleUtah.jpeg | File:KaysvilleUtah.jpeg | Ntsimp | Public domain | 1 page(s): /utah/kaysville/ | Yes: kaysville |
| dist/images/cities/layton.jpg | https://commons.wikimedia.org/wiki/File:Layton_Utah_City_Center.jpeg | File:Layton Utah City Center.jpeg | Ntsimp | Public domain | 1 page(s): /utah/layton/ | Yes: layton |
| dist/images/cities/north-salt-lake.jpg | https://commons.wikimedia.org/wiki/File:New_North_Salt_Lake_City_hall.jpg | File:New North Salt Lake City hall.jpg | Stanporter | CC BY-SA 4.0 | 1 page(s): /utah/north-salt-lake/ | Yes: north salt lake |
| dist/images/cities/south-weber.jpg | https://commons.wikimedia.org/wiki/File:South_Weber_Utah_City_Office.jpeg | File:South Weber Utah City Office.jpeg | Ntsimp | Public domain | 1 page(s): /utah/south-weber/ | Yes: south weber |
| dist/images/cities/sunset.jpg | https://commons.wikimedia.org/wiki/File:Sunset_Utah_City_Offices.jpeg | File:Sunset Utah City Offices.jpeg | Ntsimp | Public domain | 1 page(s): /utah/sunset/ | Yes: sunset |
| dist/images/cities/syracuse.jpg | https://commons.wikimedia.org/wiki/File:SyracuseUtah.jpeg | File:SyracuseUtah.jpeg | Ntsimp | Public domain | 1 page(s): /utah/syracuse/ | Yes: syracuse |
| dist/images/cities/west-bountiful.jpg | https://commons.wikimedia.org/wiki/File:West_Bountiful_Utah_City_Hall.jpeg | File:West Bountiful Utah City Hall.jpeg | Ntsimp | Public domain | 1 page(s): /utah/west-bountiful/ | Yes: west bountiful |
| dist/images/cities/west-point.jpg | https://commons.wikimedia.org/wiki/File:West_Point_Utah_Municipal_Center.jpeg | File:West Point Utah Municipal Center.jpeg | Ntsimp | Public domain | 1 page(s): /utah/west-point/ | Yes: west point |
| dist/images/cities/woods-cross.jpg | https://commons.wikimedia.org/wiki/File:Woods_Cross_Utah_Municipal_Building.jpeg | File:Woods Cross Utah Municipal Building.jpeg | Ntsimp | Public domain | 1 page(s): /utah/woods-cross/ | Yes: woods cross |
| dist/images/cities/harrisville.jpg | https://commons.wikimedia.org/wiki/File:Harrisville_Utah_City_Hall.jpeg | File:Harrisville Utah City Hall.jpeg | Ntsimp | CC0 | 1 page(s): /utah/harrisville/ | Yes: harrisville |
| dist/images/cities/hooper.jpg | https://commons.wikimedia.org/wiki/File:Hooper_UT_Aerial_View.jpg | File:Hooper UT Aerial View.jpg | Infrarrojo00 | CC BY-SA 4.0 | 1 page(s): /utah/hooper/ | Yes: hooper |
| dist/images/cities/huntsville.jpg | https://commons.wikimedia.org/wiki/File:HuntsvilleUtah.jpeg | File:HuntsvilleUtah.jpeg | Tricia Simpson | CC BY-SA 3.0 | 1 page(s): /utah/huntsville/ | Yes: huntsville |
| dist/images/cities/marriott-slaterville.jpg | https://commons.wikimedia.org/wiki/File:This_is_the_Weber_River,_12th_st-_just_east_of_1900_west-_2013-09-22_14-34.jpg | File:This is the Weber River, 12th st- just east of 1900 west- 2013-09-22 14-34.jpg | User:Sexygreatgrama | CC BY-SA 3.0 | 1 page(s): /utah/marriott-slaterville/ | Yes: marriott slaterville |
| dist/images/cities/north-ogden.jpg | https://commons.wikimedia.org/wiki/File:North_Ogden_Utah_City_Hall.jpeg | File:North Ogden Utah City Hall.jpeg | Ntsimp | CC0 | 1 page(s): /utah/north-ogden/ | Yes: north ogden |
| dist/images/cities/ogden.jpg | https://commons.wikimedia.org/wiki/File:Historic_25th_Street.jpg | File:Historic 25th Street.jpg | sirrobot | CC BY 2.0 | 2 page(s): /, /utah/ogden/ | Yes: ogden |
| dist/images/cities/ogden-valley.jpg | https://commons.wikimedia.org/wiki/File:DSC_9099_(8077410246).jpg | File:DSC 9099 (8077410246).jpg | U.S. Fish and Wildlife Service Southeast Region | Public domain | 1 page(s): /utah/ogden-valley/ | Yes: ogden valley |
| dist/images/cities/plain-city.jpg | https://commons.wikimedia.org/wiki/File:Plain_City_Hall_Utah.jpeg | File:Plain City Hall Utah.jpeg | Ntsimp | Public domain | 1 page(s): /utah/plain-city/ | Yes: plain city |
| dist/images/cities/pleasant-view.jpg | https://commons.wikimedia.org/wiki/File:Pleasant_View_Utah_City_Hall.jpeg | File:Pleasant View Utah City Hall.jpeg | Ntsimp | CC0 | 1 page(s): /utah/pleasant-view/ | Yes: pleasant view |
| dist/images/cities/riverdale.jpg | https://commons.wikimedia.org/wiki/File:Riverdale_Utah_city_hall.jpeg | File:Riverdale Utah city hall.jpeg | Ntsimp | Public domain | 1 page(s): /utah/riverdale/ | Yes: riverdale |
| dist/images/cities/roy.jpg | https://commons.wikimedia.org/wiki/File:Roy_Utah_Municipal_Center.jpeg | File:Roy Utah Municipal Center.jpeg | Ntsimp | Public domain | 1 page(s): /utah/roy/ | Yes: roy |
| dist/images/cities/south-ogden.jpg | https://commons.wikimedia.org/wiki/File:South_Ogden_city_hall.jpeg | File:South Ogden city hall.jpeg | Ntsimp | Public domain | 1 page(s): /utah/south-ogden/ | Yes: south ogden |
| dist/images/cities/uintah.jpg | https://commons.wikimedia.org/wiki/File:Uintah_Utah_City_Hall.jpeg | File:Uintah Utah City Hall.jpeg | Ntsimp | CC0 | 1 page(s): /utah/uintah/ | Yes: uintah |
| dist/images/cities/washington-terrace.jpg | https://commons.wikimedia.org/wiki/File:Washington_Terrace_Utah_City_Hall.jpeg | File:Washington Terrace Utah City Hall.jpeg | Ntsimp | CC0 | 1 page(s): /utah/washington-terrace/ | Yes: washington terrace |
| dist/images/cities/morgan.jpg | https://commons.wikimedia.org/wiki/File:Central_Morgan_Valley,_Sep_09.jpg | File:Central Morgan Valley, Sep 09.jpg | An Errant Knight | CC BY-SA 4.0 | 1 page(s): /utah/morgan/ | Yes: morgan |
| dist/images/cities/mountain-green.jpg | https://commons.wikimedia.org/wiki/File:Mountain_Green_Utah_sign.jpeg | File:Mountain Green Utah sign.jpeg | Ntsimp | Public domain | 1 page(s): /utah/mountain-green/ | Yes: mountain green |
| dist/images/cities/brigham-city.jpg | https://commons.wikimedia.org/wiki/File:Union_Block_Brigham_City_Utah.jpeg | File:Union Block Brigham City Utah.jpeg | Ntsimp | Public domain | 2 page(s): /, /utah/brigham-city/ | Yes: brigham city |
| dist/images/cities/perry.jpg | https://commons.wikimedia.org/wiki/File:Utah_(16217331845).jpg | File:Utah (16217331845).jpg | redlegsfan21 | CC BY-SA 2.0 | 1 page(s): /utah/perry/ | Yes: perry |
| dist/images/cities/tremonton.jpg | https://commons.wikimedia.org/wiki/File:Tremonten_4154_(5-12-24).jpg | File:Tremonten 4154 (5-12-24).jpg | Chris Light | CC BY-SA 4.0 | 1 page(s): /utah/tremonton/ | Yes: tremonton |
| dist/images/cities/willard.jpg | https://commons.wikimedia.org/wiki/File:Utah_(15597470683).jpg | File:Utah (15597470683).jpg | redlegsfan21 | CC BY-SA 2.0 | 1 page(s): /utah/willard/ | Yes: willard |
| dist/images/cities/hyde-park.jpg | https://commons.wikimedia.org/wiki/File:Lee_House_Hyde_Park_Utah.jpeg | File:Lee House Hyde Park Utah.jpeg | Tricia Simpson | CC BY-SA 3.0 | 1 page(s): /utah/hyde-park/ | Yes: hyde park |
| dist/images/cities/hyrum.jpg | https://commons.wikimedia.org/wiki/File:Hyrum_Reservoir_Utah.jpeg | File:Hyrum Reservoir Utah.jpeg | Ntsimp | Public domain | 1 page(s): /utah/hyrum/ | Yes: hyrum |
| dist/images/cities/logan.jpg | https://commons.wikimedia.org/wiki/File:Logan_utah_eastward.jpg | File:Logan utah eastward.jpg | UtahStizzle | Public domain | 2 page(s): /, /utah/logan/ | Yes: logan |
| dist/images/cities/nibley.jpg | https://commons.wikimedia.org/wiki/File:Nibley_utah.jpg | File:Nibley utah.jpg | UtahStizzle | Public domain | 1 page(s): /utah/nibley/ | Yes: nibley |
| dist/images/cities/north-logan.jpg | https://commons.wikimedia.org/wiki/File:Cachevalley.jpg | File:Cachevalley.jpg | UtahStizzle | Public domain | 1 page(s): /utah/north-logan/ | Yes: north logan |
| dist/images/cities/providence.jpg | https://commons.wikimedia.org/wiki/File:Zollinger_House_Providence_Utah.jpeg | File:Zollinger House Providence Utah.jpeg | Ntsimp | CC0 | 1 page(s): /utah/providence/ | Yes: providence |
| dist/images/cities/smithfield.jpg | https://commons.wikimedia.org/wiki/File:Agringer-smithfield-utah-2007-2.JPG | File:Agringer-smithfield-utah-2007-2.JPG | Arongringer | CC BY-SA 3.0 | 1 page(s): /utah/smithfield/ | Yes: smithfield |
| dist/images/cities/davis-county.jpg | https://commons.wikimedia.org/wiki/File:Davis_County_2.jpeg | File:Davis County 2.jpeg | Ntsimp | Public domain | 1 page(s): /utah/davis-county/ | Yes: davis county |
| dist/images/cities/weber-county.jpg | https://commons.wikimedia.org/wiki/File:DSC_9148_(8077412238).jpg | File:DSC 9148 (8077412238).jpg | U.S. Fish and Wildlife Service Southeast Region | Public domain | 1 page(s): /utah/weber-county/ | Yes: weber county |
| dist/images/cities/morgan-county.jpg | https://commons.wikimedia.org/wiki/File:Southern_Morgan_Valley,_Sep_09.jpg | File:Southern Morgan Valley, Sep 09.jpg | An Errant Knight | CC BY-SA 4.0 | 1 page(s): /utah/morgan-county/ | Yes: morgan county |
| dist/images/cities/box-elder-county.jpg | https://commons.wikimedia.org/wiki/File:Willard_Bay_SP_4148.jpg | File:Willard Bay SP 4148.jpg | gillfoto | CC BY-SA 4.0 | 1 page(s): /utah/box-elder-county/ | Yes: box elder county |
| dist/images/cities/cache-county.jpg | https://commons.wikimedia.org/wiki/File:Wellsville_Mountains.jpg | File:Wellsville Mountains.jpg | Steve Sellers | CC BY-SA 2.0 | 1 page(s): /utah/cache-county/ | Yes: cache county |

## Image slots waiting for new photos

Marked with an `IMAGE SLOT` comment in the HTML or `dist/summit-system.css`. Briefs are in `docs/design/reviews/2026-12-08-full-site/imagery.md`.

- Homepage reviews band: lounge photo (brief O1).
- Homepage process band: office interior (brief O6).
- Homepage team band: team group photo at the office brick.
- Homepage city row: Kaysville Main Street or Barnes Park, Summit's own photo, goes first (imagery review M6).


Farr West and West Haven have no city photo yet (`null` in `content/city-photos.json`).
