const https = require('https');
const fs = require('fs');

console.log('Downloading updated vn_units.json...');
https.get('https://raw.githubusercontent.com/madnh/hanhchinhvn/master/dist/tree.json', (res) => {
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    try {
      const json = JSON.parse(data);
      const output = [];

      for (const provCode in json) {
        const prov = json[provCode];
        const newProv = {
          code: prov.code,
          name: prov.name_with_type, // 'Tỉnh Bến Tre'
          districts: []
        };

        if (prov['quan-huyen']) {
          for (const distCode in prov['quan-huyen']) {
            const dist = prov['quan-huyen'][distCode];
            const newDist = {
              code: dist.code,
              name: dist.name_with_type, // 'Huyện Ba Tri'
              wards: []
            };

            if (dist['xa-phuong']) {
              for (const wardCode in dist['xa-phuong']) {
                const ward = dist['xa-phuong'][wardCode];
                newDist.wards.push({
                  code: ward.code,
                  name: ward.name_with_type // 'Xã An Thủy'
                });
              }
            }
            
            // Sort wards by name
            newDist.wards.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
            newProv.districts.push(newDist);
          }
        }
        
        // Sort districts by name
        newProv.districts.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
        output.push(newProv);
      }
      
      // Sort provinces by name
      output.sort((a, b) => a.name.localeCompare(b.name, 'vi'));

      fs.writeFileSync('d:/Workspace/PROJECT/LUMIweb/frontend/public/vn_units.json', JSON.stringify(output));
      console.log('Successfully updated vn_units.json with post-merger data!');
      console.log('Total provinces:', output.length);
    } catch (e) {
      console.error('Error parsing JSON:', e);
    }
  });
}).on('error', (err) => {
  console.error('Download error:', err.message);
});
