/*
 * Source: U.S. Census Bureau 2020 ZCTA-to-County Relationship File.
 * https://www.census.gov/geographies/reference-files/2020/geo/relationship-files.html
 * https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt
 *
 * Includes every 2020 ZIP Code Tabulation Area the file relates to Utah.
 * Grouped by a single positive-land-area county intersection, using the
 * national file so overlaps with other states are preserved as ambiguous.
 * Water-only intersections cannot locate a property. Census tabulation
 * areas approximate postal ZIP codes; this is not an address-level lookup.
 */
const groups = [
  ['49001','Beaver','84713 84731 84752'],
  ['49003','Box Elder','84301 84302 84306 84307 84309 84311 84312 84313 84314 84316 84324 84329 84330 84331 84334 84336 84337 84340'],
  ['49005','Cache','84304 84305 84308 84318 84319 84320 84321 84322 84325 84326 84327 84328 84332 84333 84335 84338 84339 84341'],
  ['49007','Carbon','84501 84520 84526 84529 84539 84542'],
  ['49009','Daggett','84023 84046'],
  ['49011','Davis','84010 84014 84015 84025 84037 84040 84041 84054 84056 84075 84087'],
  ['49013','Duchesne','84001 84002 84007 84021 84027 84031 84051 84072 84073'],
  ['49015','Emery','84513 84516 84518 84521 84522 84523 84528 84537'],
  ['49017','Garfield','84716 84718 84726 84735 84736 84759 84764 84776'],
  ['49019','Grand','84515 84540'],
  ['49021','Iron','84714 84719 84721 84742 84753 84756 84760 84761 84772'],
  ['49023','Juab','84628 84639 84645 84648'],
  ['49025','Kane','84710 84729 84741 84755 84758'],
  ['49027','Millard','84624 84631 84635 84636 84637 84638 84640 84644 84649 84656 84728'],
  ['49029','Morgan','84018 84050'],
  ['49031','Piute','84723 84732 84740 84743 84750'],
  ['49033','Rich','84028 84038 84064 84086'],
  ['49035','Salt Lake','84006 84009 84044 84047 84065 84070 84081 84084 84088 84092 84093 84094 84095 84096 84101 84102 84103 84104 84105 84106 84107 84108 84109 84111 84112 84113 84114 84115 84116 84117 84118 84119 84120 84121 84123 84124 84128 84129 84138 84150 84180'],
  ['49037','San Juan','84511 84512 84530 84534 84535'],
  ['49039','Sanpete','84621 84622 84623 84627 84630 84632 84634 84642 84643 84646 84647 84662 84665 84667'],
  ['49041','Sevier','84620 84652 84654 84657 84701 84711 84724 84730 84739 84754 84766'],
  ['49043','Summit','84017 84024 84033 84055 84061 84098'],
  ['49045','Tooele','84069 84071 84074 84080 84083'],
  ['49047','Uintah','84008 84026 84035 84039 84063 84076 84078 84085'],
  ['49049','Utah','84003 84004 84005 84013 84042 84043 84045 84057 84058 84059 84062 84097 84601 84602 84606 84626 84633 84651 84653 84655 84660 84663 84664'],
  ['49051','Wasatch','84032 84049 84082'],
  ['49053','Washington','84722 84725 84733 84737 84738 84745 84746 84763 84765 84767 84770 84774 84779 84780 84781 84782 84783 84784 84790'],
  ['49055','Wayne','84715 84734 84747 84749 84773'],
  ['49057','Weber','84067 84310 84317 84401 84403 84404 84408 84414'],
];
const matched = new Map(groups.flatMap(([fips, name, zips]) =>
  zips.split(' ').map(zip => [zip, [fips, `${name} County, Utah`]]),
));
const ambiguous = new Set('81324 82930 83342 84020 84022 84029 84034 84036 84052 84053 84060 84066 84315 84405 84525 84531 84532 84533 84536 84604 84629 84712 84720 84744 84751 84757 84762 84775 86044 86514'.split(' '));

/** Infer county from documented 2020 Census land intersections, not a postal address. */
export function lookupCounty(zip) {
  if (typeof zip !== 'string' && typeof zip !== 'number') return {status:'unknown'};
  const code = String(zip).trim();
  if (!/^\d{5}$/.test(code)) return {status:'unknown'};
  if (ambiguous.has(code)) return {status:'ambiguous'};
  const county = matched.get(code);
  return county ? {status:'matched',name:county[1],fips:county[0]} : {status:'unknown'};
}
