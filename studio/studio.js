/* Jack's studio, live: the home page hero. Three.js r147 scene, North PB time and weather from Open-Meteo. */
( function () {

	/**
 * https://github.com/google/model-viewer/blob/master/packages/model-viewer/src/three-components/EnvironmentScene.ts
 */
	class RoomEnvironment extends THREE.Scene {

		constructor() {

			super();
			const geometry = new THREE.BoxGeometry();
			geometry.deleteAttribute( 'uv' );
			const roomMaterial = new THREE.MeshStandardMaterial( {
				side: THREE.BackSide
			} );
			const boxMaterial = new THREE.MeshStandardMaterial();
			const mainLight = new THREE.PointLight( 0xffffff, 5.0, 28, 2 );
			mainLight.position.set( 0.418, 16.199, 0.300 );
			this.add( mainLight );
			const room = new THREE.Mesh( geometry, roomMaterial );
			room.position.set( - 0.757, 13.219, 0.717 );
			room.scale.set( 31.713, 28.305, 28.591 );
			this.add( room );
			const box1 = new THREE.Mesh( geometry, boxMaterial );
			box1.position.set( - 10.906, 2.009, 1.846 );
			box1.rotation.set( 0, - 0.195, 0 );
			box1.scale.set( 2.328, 7.905, 4.651 );
			this.add( box1 );
			const box2 = new THREE.Mesh( geometry, boxMaterial );
			box2.position.set( - 5.607, - 0.754, - 0.758 );
			box2.rotation.set( 0, 0.994, 0 );
			box2.scale.set( 1.970, 1.534, 3.955 );
			this.add( box2 );
			const box3 = new THREE.Mesh( geometry, boxMaterial );
			box3.position.set( 6.167, 0.857, 7.803 );
			box3.rotation.set( 0, 0.561, 0 );
			box3.scale.set( 3.927, 6.285, 3.687 );
			this.add( box3 );
			const box4 = new THREE.Mesh( geometry, boxMaterial );
			box4.position.set( - 2.017, 0.018, 6.124 );
			box4.rotation.set( 0, 0.333, 0 );
			box4.scale.set( 2.002, 4.566, 2.064 );
			this.add( box4 );
			const box5 = new THREE.Mesh( geometry, boxMaterial );
			box5.position.set( 2.291, - 0.756, - 2.621 );
			box5.rotation.set( 0, - 0.286, 0 );
			box5.scale.set( 1.546, 1.552, 1.496 );
			this.add( box5 );
			const box6 = new THREE.Mesh( geometry, boxMaterial );
			box6.position.set( - 2.193, - 0.369, - 5.547 );
			box6.rotation.set( 0, 0.516, 0 );
			box6.scale.set( 3.875, 3.487, 2.986 );
			this.add( box6 );

			// -x right
			const light1 = new THREE.Mesh( geometry, createAreaLightMaterial( 50 ) );
			light1.position.set( - 16.116, 14.37, 8.208 );
			light1.scale.set( 0.1, 2.428, 2.739 );
			this.add( light1 );

			// -x left
			const light2 = new THREE.Mesh( geometry, createAreaLightMaterial( 50 ) );
			light2.position.set( - 16.109, 18.021, - 8.207 );
			light2.scale.set( 0.1, 2.425, 2.751 );
			this.add( light2 );

			// +x
			const light3 = new THREE.Mesh( geometry, createAreaLightMaterial( 17 ) );
			light3.position.set( 14.904, 12.198, - 1.832 );
			light3.scale.set( 0.15, 4.265, 6.331 );
			this.add( light3 );

			// +z
			const light4 = new THREE.Mesh( geometry, createAreaLightMaterial( 43 ) );
			light4.position.set( - 0.462, 8.89, 14.520 );
			light4.scale.set( 4.38, 5.441, 0.088 );
			this.add( light4 );

			// -z
			const light5 = new THREE.Mesh( geometry, createAreaLightMaterial( 20 ) );
			light5.position.set( 3.235, 11.486, - 12.541 );
			light5.scale.set( 2.5, 2.0, 0.1 );
			this.add( light5 );

			// +y
			const light6 = new THREE.Mesh( geometry, createAreaLightMaterial( 100 ) );
			light6.position.set( 0.0, 20.0, 0.0 );
			light6.scale.set( 1.0, 0.1, 1.0 );
			this.add( light6 );

		}
		dispose() {

			const resources = new Set();
			this.traverse( object => {

				if ( object.isMesh ) {

					resources.add( object.geometry );
					resources.add( object.material );

				}

			} );
			for ( const resource of resources ) {

				resource.dispose();

			}

		}

	}
	function createAreaLightMaterial( intensity ) {

		const material = new THREE.MeshBasicMaterial();
		material.color.setScalar( intensity );
		return material;

	}

	THREE.RoomEnvironment = RoomEnvironment;

} )();
( function () {

	const _tempNormal = new THREE.Vector3();
	function getUv( faceDirVector, normal, uvAxis, projectionAxis, radius, sideLength ) {

		const totArcLength = 2 * Math.PI * radius / 4;

		// length of the planes between the arcs on each axis
		const centerLength = Math.max( sideLength - 2 * radius, 0 );
		const halfArc = Math.PI / 4;

		// Get the vector projected onto the Y plane
		_tempNormal.copy( normal );
		_tempNormal[ projectionAxis ] = 0;
		_tempNormal.normalize();

		// total amount of UV space alloted to a single arc
		const arcUvRatio = 0.5 * totArcLength / ( totArcLength + centerLength );

		// the distance along one arc the point is at
		const arcAngleRatio = 1.0 - _tempNormal.angleTo( faceDirVector ) / halfArc;
		if ( Math.sign( _tempNormal[ uvAxis ] ) === 1 ) {

			return arcAngleRatio * arcUvRatio;

		} else {

			// total amount of UV space alloted to the plane between the arcs
			const lenUv = centerLength / ( totArcLength + centerLength );
			return lenUv + arcUvRatio + arcUvRatio * ( 1.0 - arcAngleRatio );

		}

	}

	class RoundedBoxGeometry extends THREE.BoxGeometry {

		constructor( width = 1, height = 1, depth = 1, segments = 2, radius = 0.1 ) {

			// ensure segments is odd so we have a plane connecting the rounded corners
			segments = segments * 2 + 1;

			// ensure radius isn't bigger than shortest side
			radius = Math.min( width / 2, height / 2, depth / 2, radius );
			super( 1, 1, 1, segments, segments, segments );

			// if we just have one segment we're the same as a regular box
			if ( segments === 1 ) return;
			const geometry2 = this.toNonIndexed();
			this.index = null;
			this.attributes.position = geometry2.attributes.position;
			this.attributes.normal = geometry2.attributes.normal;
			this.attributes.uv = geometry2.attributes.uv;

			//

			const position = new THREE.Vector3();
			const normal = new THREE.Vector3();
			const box = new THREE.Vector3( width, height, depth ).divideScalar( 2 ).subScalar( radius );
			const positions = this.attributes.position.array;
			const normals = this.attributes.normal.array;
			const uvs = this.attributes.uv.array;
			const faceTris = positions.length / 6;
			const faceDirVector = new THREE.Vector3();
			const halfSegmentSize = 0.5 / segments;
			for ( let i = 0, j = 0; i < positions.length; i += 3, j += 2 ) {

				position.fromArray( positions, i );
				normal.copy( position );
				normal.x -= Math.sign( normal.x ) * halfSegmentSize;
				normal.y -= Math.sign( normal.y ) * halfSegmentSize;
				normal.z -= Math.sign( normal.z ) * halfSegmentSize;
				normal.normalize();
				positions[ i + 0 ] = box.x * Math.sign( position.x ) + normal.x * radius;
				positions[ i + 1 ] = box.y * Math.sign( position.y ) + normal.y * radius;
				positions[ i + 2 ] = box.z * Math.sign( position.z ) + normal.z * radius;
				normals[ i + 0 ] = normal.x;
				normals[ i + 1 ] = normal.y;
				normals[ i + 2 ] = normal.z;
				const side = Math.floor( i / faceTris );
				switch ( side ) {

					case 0:
						// right

						// generate UVs along Z then Y
						faceDirVector.set( 1, 0, 0 );
						uvs[ j + 0 ] = getUv( faceDirVector, normal, 'z', 'y', radius, depth );
						uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
						break;
					case 1:
						// left

						// generate UVs along Z then Y
						faceDirVector.set( - 1, 0, 0 );
						uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'y', radius, depth );
						uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'z', radius, height );
						break;
					case 2:
						// top

						// generate UVs along X then Z
						faceDirVector.set( 0, 1, 0 );
						uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
						uvs[ j + 1 ] = getUv( faceDirVector, normal, 'z', 'x', radius, depth );
						break;
					case 3:
						// bottom

						// generate UVs along X then Z
						faceDirVector.set( 0, - 1, 0 );
						uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'z', radius, width );
						uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'z', 'x', radius, depth );
						break;
					case 4:
						// front

						// generate UVs along X then Y
						faceDirVector.set( 0, 0, 1 );
						uvs[ j + 0 ] = 1.0 - getUv( faceDirVector, normal, 'x', 'y', radius, width );
						uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
						break;
					case 5:
						// back

						// generate UVs along X then Y
						faceDirVector.set( 0, 0, - 1 );
						uvs[ j + 0 ] = getUv( faceDirVector, normal, 'x', 'y', radius, width );
						uvs[ j + 1 ] = 1.0 - getUv( faceDirVector, normal, 'y', 'x', radius, height );
						break;

				}

			}

		}

	}

	THREE.RoundedBoxGeometry = RoundedBoxGeometry;

} )();

{
const $=id=>document.getElementById(id);
const V3=THREE.Vector3, PI=Math.PI, DEG=PI/180;
THREE.ColorManagement.legacyMode=false;

/* ---------- plan (meters). Main room 14' x 20'. Front (-z) = slider + balcony. Back (+z) = hallway, bath, entry ---------- */
const W=4.27, D=6.1, H=2.6, T=0.14;
const X0=-W/2, X1=W/2, Z0=-D/2, Z1=D/2;
const HX=-0.95, ZE=Z1+2.55;              // hallway runs x X0..HX, from Z1 back to the entry door at ZE
const ROOM={x0:X0,x1:X1,z0:Z0,z1:Z1};
const HALL={x0:X0,x1:HX,z0:Z1,z1:ZE};
const BAL={x0:X0,x1:X1,z0:Z0-1.22,z1:Z0};
const KIT={x0:X1-0.64,x1:X1,z0:Z0,z1:1.6};
const CLOSET={x0:HX,x1:HX+0.62,z0:Z1+1.25,z1:ZE};

/* ---------- renderer ---------- */
const HERO=document.getElementById('studio');const cv=$('studio-c');
const R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'});
R.setPixelRatio(Math.min(devicePixelRatio||1,2));
R.outputEncoding=THREE.sRGBEncoding;
R.toneMapping=THREE.ACESFilmicToneMapping;
R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap;
const S=new THREE.Scene();
const pm=new THREE.PMREMGenerator(R);
S.environment=pm.fromScene(new THREE.RoomEnvironment(),0.04).texture;
const cam=new THREE.PerspectiveCamera(42,1,0.05,300);

/* ---------- pointer: taps only (no dragging). Drag empty space to look around ---------- */
const ray=new THREE.Raycaster(),ndc=new THREE.Vector2();
const drag=null;let down=null;
cv.addEventListener('pointerdown',e=>{if(e.isPrimary)down={x:e.clientX,y:e.clientY}});
cv.addEventListener('pointerup',e=>{if(!down||!e.isPrimary)return;const d=down;down=null;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>8)return;hideHint();tap(e)});
cv.addEventListener('pointercancel',()=>down=null);
function setNdc(e){const r=cv.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1)}
function itemOf(o){while(o&&!o.userData.item)o=o.parent;return o&&o.userData.item}

const ctl={target:new V3(),update(){}};

/* ---------- textures ---------- */
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const aniso=R.capabilities.getMaxAnisotropy();
function ctex(sz,draw,rep,srgb=true){const c=document.createElement('canvas');c.width=c.height=sz;draw(c.getContext('2d'),sz);const t=new THREE.CanvasTexture(c);if(srgb)t.encoding=THREE.sRGBEncoding;t.wrapS=t.wrapT=THREE.RepeatWrapping;if(rep)t.repeat.set(rep[0],rep[1]);t.anisotropy=aniso;return t}
function grain(g,x,y,w,h,n,a,col='80,52,25'){for(let k=0;k<n;k++){g.strokeStyle=`rgba(${col},${a*(0.4+rnd())})`;g.lineWidth=0.6+rnd()*1.6;g.beginPath();const yy=y+rnd()*h;g.moveTo(x,yy);g.bezierCurveTo(x+w*.33,yy+(rnd()-.5)*9,x+w*.66,yy+(rnd()-.5)*9,x+w,yy+(rnd()-.5)*7);g.stroke()}}
// grey wood-look plank floor, planks run front to back like the real one
const floorTex=ctex(1024,(g,s)=>{const rows=6,h=s/rows;for(let r=0;r<rows;r++){let x=-rnd()*s*.6;while(x<s){const len=s*(.45+rnd()*.45);g.fillStyle=`hsl(${28+rnd()*8},${7+rnd()*5}%,${57+rnd()*7}%)`;g.fillRect(x,r*h,len,h);grain(g,x,r*h,len,h,18,.08,'70,62,55');g.fillStyle='rgba(60,55,50,.35)';g.fillRect(x,r*h,2,h);x+=len}g.fillStyle='rgba(60,55,50,.3)';g.fillRect(0,r*h,s,2)}});
floorTex.rotation=PI/2;floorTex.repeat.set((D+2.6)/2.4,W/2.4);
const oakTex=ctex(512,(g,s)=>{g.fillStyle='#ecdfc8';g.fillRect(0,0,s,s);grain(g,0,0,s,s,70,.06)});
const murphyTex=ctex(512,(g,s)=>{g.fillStyle='#e2cfae';g.fillRect(0,0,s,s);g.save();g.translate(s,0);g.rotate(PI/2);grain(g,0,0,s,s,90,.09);g.restore()});
const brownTex=ctex(512,(g,s)=>{g.fillStyle='#b98d62';g.fillRect(0,0,s,s);grain(g,0,0,s,s,60,.12)});
const butcherTex=ctex(512,(g,s)=>{for(let i=0;i<10;i++){g.fillStyle=`hsl(30,${40+rnd()*12}%,${50+rnd()*12}%)`;g.fillRect(0,i*s/10,s,s/10)}grain(g,0,0,s,s,90,.1)});
const fabTex=ctex(256,(g,s)=>{const d=g.createImageData(s,s);for(let i=0;i<d.data.length;i+=4){const v=225+rnd()*30|0;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}g.putImageData(d,0,0)},[3,3]);
const weaveTex=ctex(256,(g,s)=>{g.fillStyle='#c9a978';g.fillRect(0,0,s,s);for(let y=0;y<s;y+=8)for(let x=0;x<s;x+=16){g.fillStyle=`rgba(90,60,25,${0.12+rnd()*0.12})`;g.fillRect(x+((y/8)%2)*8,y,8,7)}});
const runnerTex=ctex(512,(g,s)=>{g.fillStyle='#d9ccb4';g.fillRect(0,0,s,s);for(let y=0;y<s;y+=4){g.fillStyle=`rgba(120,100,70,${0.08+rnd()*0.1})`;g.fillRect(0,y,s,2)}g.strokeStyle='rgba(110,92,64,.5)';g.lineWidth=10;g.strokeRect(14,14,s-28,s-28)});
const blindTex=ctex(128,(g,s)=>{g.fillStyle='#f4f2ee';g.fillRect(0,0,s,s);for(let y=0;y<s;y+=8){g.fillStyle='rgba(0,0,0,.12)';g.fillRect(0,y,s,1)}},[1,6]);
const louverTex=ctex(256,(g,s)=>{g.fillStyle='#f3f1ec';g.fillRect(0,0,s,s);for(let y=10;y<s-10;y+=10){g.fillStyle='rgba(0,0,0,.14)';g.fillRect(16,y,s-32,3)}});

/* ---------- materials ---------- */
const MATS=[];
function mat(o){const m=new THREE.MeshStandardMaterial(Object.assign({roughness:.8,metalness:0},o));MATS.push(m);return m}
const M={
  floor:mat({map:floorTex,roughness:.5}),
  wall:mat({color:'#eeebe5',roughness:.95}),
  trim:mat({color:'#f7f6f2',roughness:.55}),
  oakW:mat({map:oakTex,roughness:.7}),
  murphy:mat({map:murphyTex,roughness:.6}),
  white:mat({color:'#f4f3ef',roughness:.5}),
  shaker:mat({color:'#f6f6f3',roughness:.45}),
  fabric:mat({map:fabTex,color:'#93948f',roughness:1}),
  fabric2:mat({map:fabTex,color:'#a2a39e',roughness:1}),
  basket:mat({map:weaveTex,roughness:1}),
  dark:mat({color:'#2b2a28',roughness:.5}),
  black:mat({color:'#1c1c1d',roughness:.45,metalness:.4}),
  metal:mat({color:'#3a3d40',roughness:.35,metalness:.8}),
  chrome:mat({color:'#d7d9db',roughness:.2,metalness:1}),
  counter:mat({color:'#f3f2ee',roughness:.22}),
  steel:mat({color:'#c2c5c8',roughness:.28,metalness:.9}),
  glass:new THREE.MeshStandardMaterial({color:'#bcd7ea',roughness:.05,metalness:.1,transparent:true,opacity:.16,depthWrite:false}),
  frame:mat({color:'#e9e7e2',roughness:.5}),
  rail:mat({color:'#2f3133',roughness:.5,metalness:.5}),
  porcelain:mat({color:'#fbfbf9',roughness:.15}),
  sheet:mat({map:fabTex,color:'#fbfaf7',roughness:1}),
  duvet:mat({map:fabTex,color:'#c9ccc8',roughness:1}),
  brown:mat({map:brownTex,roughness:.75}),
  butcher:mat({map:butcherTex,roughness:.6}),
  pad:mat({map:fabTex,color:'#55575a',roughness:1}),
  leaf:mat({color:'#3f7d45',roughness:.7}),
  leaf2:mat({color:'#5a9a52',roughness:.7}),
  pot:mat({color:'#b8623d',roughness:.8}),
  bamboo:mat({color:'#d8bb88',roughness:.6}),
  cot:mat({map:fabTex,color:'#4b4f55',roughness:.95}),
  snuffle:mat({map:fabTex,color:'#3f78c4',roughness:1}),
  fur:mat({color:'#1d1a18',roughness:.75}),
  tan:mat({color:'#9b5a2a',roughness:.8}),
  nose:mat({color:'#0d0c0c',roughness:.3}),
  runner:mat({map:runnerTex,roughness:1}),
  screen:mat({color:'#0d0f12',roughness:.12,metalness:.3}),
  bulb:new THREE.MeshStandardMaterial({color:'#fff2d8',roughness:.1,transparent:true,opacity:.55,emissive:'#ffc979',emissiveIntensity:0}),
  concrete:mat({color:'#bdb7ad',roughness:.95}),
  strip:new THREE.MeshStandardMaterial({color:'#fff3dc',emissive:'#ffd9a0',emissiveIntensity:0}),
  blind:mat({map:blindTex,roughness:.7}),
  louver:mat({map:louverTex,roughness:.6}),
  panel:mat({color:'#9da2a6',roughness:.5,metalness:.4}),
  shoe:['#1f1f22','#e9e7e3','#38506b'].map(c=>mat({color:c,roughness:.6})),
  book:['#c44b3a','#2f5d8a','#e2c36b','#2e6b56','#f1ede4','#1f2a35','#9d5a8c','#d97a3e'].map(c=>mat({color:c,roughness:.7}))
};

/* ---------- geometry helpers (y = bottom) ---------- */
function box(w,h,d,m,x=0,y=0,z=0,r=0){const g=r?new THREE.RoundedBoxGeometry(w,h,d,3,Math.min(r,w/2.1,h/2.1,d/2.1)):new THREE.BoxGeometry(w,h,d);const o=new THREE.Mesh(g,m);o.position.set(x,y+h/2,z);return o}
function cyl(rt,rb,h,m,x=0,y=0,z=0,seg=18){const o=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),m);o.position.set(x,y+h/2,z);return o}
function sph(r,m,x,y,z,sx=1,sy=1,sz=1){const o=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);return o}
function shade(g,cast=true){g.traverse(o=>{if(o.isMesh){o.castShadow=cast;o.receiveShadow=true}});return g}
// a shaker door facing +x (for cabinets on the right wall, fronts face -x we mirror with sign)
function shakerDoor(g,x,y,z,w,h,face){const f=0.018,r=0.06;const o=new THREE.Group();o.position.set(x,y,z);g.add(o);
  o.add(box(f,h,w,M.shaker,0,0,0));
  for(const[dy,hh,dz,ww]of[[0,r,0,w],[h-r,r,0,w],[0,h,-w/2+r/2,r],[0,h,w/2-r/2,r]])o.add(box(0.012,hh,ww,M.shaker,face*0.012,dy,dz));
  return o}
function pull(g,x,y,z,vert,len=0.16){const p=box(0.012,vert?len:0.012,vert?0.012:len,M.chrome,x,y,z);g.add(p);return p}

/* ---------- architecture ---------- */
const arch=new THREE.Group();S.add(arch);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(W,ZE-Z0),M.floor);floor.rotation.x=-PI/2;floor.position.z=(Z0+ZE)/2;floor.receiveShadow=true;arch.add(floor);

const casterMat=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false});const casters=[];
const walls=[];
function wall(n,segs){
  const g=new THREE.Group();arch.add(g);
  for(const[x0,z0,x1,z1,y0,y1]of segs){
    const geo=new THREE.BoxGeometry(Math.abs(x1-x0),y1-y0,Math.abs(z1-z0));
    const m=new THREE.Mesh(geo,M.wall);m.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);m.receiveShadow=true;g.add(m);
    const c=new THREE.Mesh(geo,casterMat);c.position.copy(m.position);c.castShadow=true;S.add(c);casters.push(c);
  }
  const bb=new THREE.Box3().setFromObject(g),c=new V3();bb.getCenter(c);c.y=0;
  walls.push({g,n:new V3(...n),c});return g;
}
// front: small high window over the desk, slider to the balcony
const WIN=[-1.65,-0.7,1.55,2.15], SL=[-0.2,1.3,0,2.25];
const front=wall([0,0,-1],[[X0-T,Z0-T,WIN[0],Z0,0,H],[WIN[0],Z0-T,WIN[1],Z0,0,WIN[2]],[WIN[0],Z0-T,WIN[1],Z0,WIN[3],H],[WIN[1],Z0-T,SL[0],Z0,0,H],[SL[0],Z0-T,SL[1],Z0,SL[3],H],[SL[1],Z0-T,X1+T,Z0,0,H]]);
const left=wall([-1,0,0],[[X0-T,Z0-T,X0,ZE+T,0,H]]);
const right=wall([1,0,0],[[X1,Z0-T,X1+T,ZE+T,0,H]]);
// far end: entry door in the hallway
const DOOR=[-1.98,-1.1];
const endW=wall([0,0,1],[[X0-T,ZE,DOOR[0],ZE+T,0,H],[DOOR[0],ZE,DOOR[1],ZE+T,2.1,H],[DOOR[1],ZE,X1+T,ZE+T,0,H]]);
// back of the main room (bath + utility closet behind it), hallway opening on the left
const back=wall([0,0,1],[[HX,Z1,X1,Z1+0.1,0,H]]);
// hallway wall: bathroom door, then the sliding closet
const BD=[Z1+0.2,Z1+1.0];
const hallW=wall([1,0,0],[[HX,Z1,HX+0.1,BD[0],0,H],[HX,BD[0],HX+0.1,BD[1],2.1,H],[HX,BD[1],HX+0.1,CLOSET.z0,0,H],[HX,CLOSET.z0,HX+0.1,ZE,2.2,H]]);
{const c=new THREE.Mesh(new THREE.BoxGeometry(W+2*T,0.1,ZE-Z0+2*T),casterMat);c.position.set(0,H+0.05,(Z0+ZE)/2);c.castShadow=true;S.add(c);casters.push(c)}

// baseboards
for(const[x0,z0,x1,z1]of[[X0,Z0,X0+0.012,ZE],[X1-0.012,KIT.z1,X1,Z1],[X0,Z0,SL[0],Z0+0.012],[HX,Z1-0.012,X1,Z1],[HX-0.012,Z1,HX,ZE]]){const b=new THREE.Mesh(new THREE.BoxGeometry(Math.max(x1-x0,0.012),0.09,Math.max(z1-z0,0.012)),M.trim);b.position.set((x0+x1)/2,0.045,(z0+z1)/2);b.receiveShadow=true;arch.add(b)}

// glass, frames and blinds ride on the front wall so they cut away with it
function pane(x0,x1,y0,y1){const z=Z0-T/2;const g=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,y1-y0),M.glass);g.position.set((x0+x1)/2,(y0+y1)/2,z);front.add(g);
  const f=0.045;for(const[a,b,c,d]of[[x0,x1,y0,y0+f],[x0,x1,y1-f,y1],[x0,x0+f,y0,y1],[x1-f,x1,y0,y1]]){const m=new THREE.Mesh(new THREE.BoxGeometry(b-a,d-c,0.07),M.frame);m.position.set((a+b)/2,(c+d)/2,z);front.add(m)}}
pane(WIN[0],WIN[1],WIN[2],WIN[3]);pane(SL[0],(SL[0]+SL[1])/2,SL[2],SL[3]);pane((SL[0]+SL[1])/2,SL[1],SL[2],SL[3]);
// mini blind on the small window, half up
front.add(box(WIN[1]-WIN[0]-0.04,0.28,0.02,M.blind,(WIN[0]+WIN[1])/2,WIN[3]-0.3,Z0+0.03));
// vertical blinds on the slider, drawn all the way open to the left
const blinds=new THREE.Group();front.add(blinds);
for(let i=0;i<18;i++){const v=box(0.089,2.22,0.006,M.blind,SL[0]-0.12+i*0.011,0.06,Z0+0.08);v.rotation.y=PI/2-0.25;blinds.add(v)}
blinds.add(box(SL[1]-SL[0]+0.25,0.07,0.08,M.blind,(SL[0]+SL[1])/2,2.28,Z0+0.08));

const cans=new THREE.Group();S.add(cans);
// entry door, coat hooks, hall closet, bathroom door, utility closet, panel, recessed lights
{const a=arch;
 a.add(box(DOOR[1]-DOOR[0],2.08,0.045,M.white,(DOOR[0]+DOOR[1])/2,0,ZE-0.025));a.add(sph(0.028,M.chrome,DOOR[1]-0.1,1.0,ZE-0.07));
 for(const[y,h]of[[0.25,0.75],[1.15,0.75]])a.add(box(0.58,h,0.01,M.trim,(DOOR[0]+DOOR[1])/2,y,ZE-0.05));
 a.add(box(0.025,0.1,0.5,M.oakW,X0+0.012,1.62,ZE-0.75));for(let i=0;i<5;i++)a.add(sph(0.018,M.oakW,X0+0.04,1.67,ZE-0.95+i*0.1));
 // closet: dark interior box with two sliding doors facing the hall
 a.add(box(CLOSET.x1-CLOSET.x0,2.2,CLOSET.z1-CLOSET.z0,M.wall,(CLOSET.x0+CLOSET.x1)/2,0,(CLOSET.z0+CLOSET.z1)/2));
 const cl=CLOSET.z1-CLOSET.z0;for(let i=0;i<2;i++){const dz=CLOSET.z0+cl/4+i*cl/2;a.add(box(0.03,2.15,cl/2+0.02,M.white,HX-0.02-i*0.03,0.02,dz));a.add(cyl(0.02,0.02,0.005,M.dark,HX-0.04-i*0.03,1.0,dz+(i?-1:1)*(cl/4-0.06)).rotateZ(PI/2))}
 // bathroom door, swung open into the bath
 const bd=box(0.78,2.05,0.035,M.white,0,0,0);const piv=new THREE.Group();piv.position.set(HX+0.1,0,BD[0]);piv.add(bd);bd.position.set(0.39,1.025,0);piv.rotation.y=-1.35;a.add(piv);
 // louvered utility closet + electrical panel on the back wall of the room
 a.add(box(0.72,2.05,0.03,M.louver,0.55,0,Z1-0.015));a.add(sph(0.025,M.chrome,0.24,1.0,Z1-0.04));
 a.add(box(0.5,0.6,0.02,M.panel,-0.45,1.15,Z1-0.01));
 for(const[x,z]of[[0,-1.6],[0,0.2],[1.5,-1.9],[1.5,-0.3],[1.5,1.1],[-1.5,4.3]]){const l=cyl(0.09,0.09,0.01,M.strip,x,H-0.012,z,24);cans.add(l)}
}

let uppers;
// kitchen run along the right wall: fridge at the slider end, then coffee, dishwasher, sink, range + microwave
{const k=new THREE.Group();arch.add(k);const fx=X1-0.32,front=X1-0.62;
 const up=new THREE.Group();arch.add(up);uppers=up;
 k.add(box(0.74,1.78,0.76,M.steel,X1-0.38,0,Z0+0.4,0.02));k.add(box(0.02,0.7,0.02,M.chrome,X1-0.76,0.25,Z0+0.72));k.add(box(0.02,0.4,0.02,M.chrome,X1-0.76,1.25,Z0+0.72));
 k.add(box(0.7,0.004,0.74,M.dark,X1-0.38,1.14,Z0+0.4));
 const run0=Z0+0.8,run1=KIT.z1;
 k.add(box(0.58,0.1,run1-run0,M.dark,fx+0.02,0,(run0+run1)/2));
 k.add(box(0.6,0.8,run1-run0,M.shaker,fx,0.1,(run0+run1)/2));
 k.add(box(0.64,0.035,run1-run0,M.counter,fx,0.9,(run0+run1)/2));
 const seg=[['cab',0.75],['dw',0.6],['sink',0.9],['cab',0.45],['range',0.76],['cab',run1-run0-3.46]];
 let z=run0;for(const[t,w]of seg){const c=z+w/2;
   if(t==='dw'){k.add(box(0.02,0.78,w-0.02,M.steel,front-0.005,0.1,c));k.add(box(0.03,0.02,w-0.1,M.chrome,front-0.03,0.8,c))}
   else if(t==='range'){k.add(box(0.03,0.76,w-0.02,M.black,front-0.01,0.12,c));k.add(box(0.64,0.03,w,M.black,fx,0.905,c));k.add(box(0.03,0.02,w-0.12,M.chrome,front-0.04,0.72,c));
     k.add(box(0.1,0.14,w,M.black,X1-0.05,0.93,c));
     up.add(box(0.4,0.4,w,M.steel,X1-0.2,1.45,c));up.add(box(0.005,0.26,0.44,M.screen,X1-0.401,1.52,c-0.08))}
   else{const doors=w>0.6?2:1;for(let i=0;i<doors;i++){const dw=w/doors,dz=z+dw*i+dw/2;shakerDoor(k,front,0.12,dz,dw-0.02,0.58,-1);pull(k,front-0.03,0.55,dz+(doors>1?(i?-1:1)*(dw/2-0.06):dw/2-0.07),1)}
     shakerDoor(k,front,0.73,c,w-0.02,0.15,-1);pull(k,front-0.03,0.8,c,0,0.16)}
   if(t==='sink'){k.add(box(0.42,0.02,0.7,M.steel,fx,0.92,c));const f=new THREE.Group();f.position.set(X1-0.07,0.935,c);f.add(cyl(0.016,0.016,0.32,M.chrome,0,0,0));const arc=new THREE.Mesh(new THREE.TorusGeometry(0.09,0.012,8,16,PI),M.chrome);arc.rotation.y=PI/2;arc.position.set(-0.09,0.32,0);arc.rotation.z=0;f.add(arc);arc.rotation.set(0,0,0);arc.position.set(-0.09,0.32,0);f.add(cyl(0.012,0.012,0.08,M.chrome,-0.18,0.24,0));k.add(f)}
   if(t==='cab'&&z===run0){k.add(box(0.2,0.3,0.24,M.white,X1-0.2,0.935,c-0.1,0.02));k.add(cyl(0.06,0.06,0.13,M.dark,X1-0.25,0.935,c-0.1))}
   z+=w}
 // uppers (hidden while the right wall is cut away, so the dollhouse view sees the counters)
 const ux=X1-0.17,uf=X1-0.34;let u=Z0;const ups=[[0.78,0.4,1.85],[0.75,0.78,1.45],[0.6,0.78,1.45],[0.9,0.6,1.63],[0.45,0.78,1.45],[0.76,0.35,1.88],[run1-run0-3.46,0.78,1.45]];
 for(const[w,h,y]of ups){const c=u+w/2;up.add(box(0.34,h,w,M.shaker,ux,y,c));const doors=w>0.6?2:1;for(let i=0;i<doors;i++){const dw=w/doors,dz=u+dw*i+dw/2;shakerDoor(up,uf,y+0.01,dz,dw-0.02,h-0.02,-1);pull(up,uf-0.02,y+0.06,dz+(doors>1?(i?-1:1)*(dw/2-0.06):dw/2-0.07),1)}u+=w}
 shade(up);
 const st=new THREE.Mesh(new THREE.BoxGeometry(0.03,0.01,run1-run0-0.2),M.strip);st.position.set(X1-0.3,1.445,(run0+run1)/2);up.add(st);
 shade(k);}

// bathroom behind the back wall: tub, toilet, vanity
{const b=new THREE.Group();arch.add(b);
 b.add(box(0.76,0.5,1.52,M.porcelain,X1-0.38,0,ZE-0.76,0.04));b.add(box(0.62,0.06,1.38,mat({color:'#e9ecee',roughness:.1}),X1-0.38,0.46,ZE-0.76));
 b.add(box(0.02,1.4,1.52,M.porcelain,X1-0.76,0.5,ZE-0.76));b.add(cyl(0.01,0.01,0.76,M.chrome,X1-0.38,2.0,ZE-1.52).rotateZ(PI/2));
 b.add(box(0.38,0.4,0.55,M.porcelain,0.7,0,ZE-0.3,0.08));b.add(box(0.42,0.36,0.18,M.porcelain,0.7,0.4,ZE-0.1,0.03));
 b.add(box(0.62,0.82,0.48,M.shaker,0.05,0,ZE-0.25));b.add(box(0.64,0.04,0.5,M.counter,0.05,0.82,ZE-0.25));b.add(box(0.55,0.75,0.02,mat({color:'#cfd8dd',roughness:.05,metalness:.9}),0.05,1.1,ZE-0.01));
 shade(b);}

// balcony, full width, 4 ft deep
{const b=new THREE.Group();arch.add(b);const cx=0,cz=(BAL.z0+BAL.z1)/2,bw=BAL.x1-BAL.x0,bd=BAL.z1-BAL.z0;
 b.add(box(bw+0.2,0.22,bd+0.1,M.concrete,cx,-0.22,cz-0.05));
 const rh=1.07;b.add(box(bw+0.2,0.05,0.06,M.rail,cx,rh,BAL.z0-0.07));
 for(const x of[BAL.x0-0.07,BAL.x1+0.07])b.add(box(0.05,0.05,bd+0.1,M.rail,x,rh,cz-0.05));
 for(let i=0;i<=4;i++)b.add(box(0.05,rh,0.05,M.rail,BAL.x0-0.07+i*(bw+0.14)/4,0,BAL.z0-0.07));
 for(const x of[BAL.x0-0.07,BAL.x1+0.07])b.add(box(0.05,rh,0.05,M.rail,x,0,BAL.z1-0.05));
 const gl=new THREE.Mesh(new THREE.PlaneGeometry(bw+0.14,0.9),M.glass);gl.position.set(cx,0.55,BAL.z0-0.07);b.add(gl);
 for(const x of[BAL.x0-0.07,BAL.x1+0.07]){const s=new THREE.Mesh(new THREE.PlaneGeometry(bd,0.9),M.glass);s.rotation.y=PI/2;s.position.set(x,0.55,cz);b.add(s)}
 shade(b);}

/* ---------- outside: sky, ground, palms ---------- */
const sky=new THREE.Mesh(new THREE.SphereGeometry(120,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{top:{value:new THREE.Color()},bot:{value:new THREE.Color()}},
  vertexShader:'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top;uniform vec3 bot;varying float h;void main(){float t=pow(clamp(h*1.4+.12,0.,1.),.7);gl_FragColor=vec4(mix(bot,top,t),1.);}'}));
S.add(sky);
const groundM=mat({color:'#97a47f',roughness:1});
const ground=new THREE.Mesh(new THREE.CircleGeometry(90,48),groundM);ground.rotation.x=-PI/2;ground.position.y=-3.4;ground.receiveShadow=true;S.add(ground);
const out=new THREE.Group();S.add(out);
seed=21;
for(const[x,z,h]of[[-5.2,-5.9,8],[-10.5,-5.8,9],[-16,-5.9,8.5],[9.2,-5.9,9],[13,-5.8,8],[18,-5.9,8.5],[-14,7,7.5],[17,14,8.5]]){
  const tr=new THREE.Group();tr.position.set(x,-3.4,z);out.add(tr);
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.12,0.2,h,8),mat({color:'#8a7158',roughness:1}));trunk.position.y=h/2;trunk.rotation.z=(rnd()-.5)*0.12;tr.add(trunk);
  for(let i=0;i<9;i++){const f=new THREE.Mesh(new THREE.ConeGeometry(0.35,2.6,5),i%2?M.leaf:M.leaf2);const a=i/9*PI*2;f.position.set(Math.cos(a)*1.1,h-0.25,Math.sin(a)*1.1);f.rotation.set(Math.sin(a)*1.75,0,-Math.cos(a)*1.75);f.scale.z=0.25;tr.add(f)}
}
/* ---------- the neighborhood: building, boardwalk, beach, ocean, cafe next door ---------- */
const GY=-3.4;
{const stucco=mat({color:'#f1ebe1',roughness:.95}),trimB=mat({color:'#5f7f8f',roughness:.6});
 // the rest of our building under the unit
 const bx0=X0-T-0.9,bx1=X1+T+0.9,bz0=BAL.z0+0.3,bz1=ZE+T;
 out.add(box(bx1-bx0,-0.22-GY,bz1-bz0,stucco,(bx0+bx1)/2,GY,(bz0+bz1)/2));
 for(const x of[-1.2,0.9])out.add(box(1.3,1.2,0.04,M.glass,x,GY+1.2,bz0-0.02));
 out.add(box(bx1-bx0+0.1,0.12,bz1-bz0+0.1,trimB,(bx0+bx1)/2,-0.34,(bz0+bz1)/2));
 // planter strip with low shrubs
 for(let i=0;i<9;i++)out.add(sph(0.45+rnd()*0.2,i%2?M.leaf:M.leaf2,-4+i,GY+0.3,bz0-0.7,1,0.7,1));
 // boardwalk, sand, wet sand, ocean
 const walkM=mat({color:'#ddd6ca',roughness:.95}),sandM=mat({color:'#ecdcb8',roughness:1}),wetM=mat({color:'#cdb98f',roughness:.6});
 const flat=(w,d,m,x,y,z)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(w,d),m);p.rotation.x=-PI/2;p.position.set(x,y,z);p.receiveShadow=true;S.add(p);return p};
 flat(160,1.6,walkM,0,GY+0.02,-5.6);
 flat(160,4.6,sandM,0,GY+0.015,-8.7);
 flat(160,1.0,wetM,0,GY+0.016,-11.5);
 window.__ocean=flat(400,180,mat({color:'#2c7fae',roughness:.25,metalness:.05}),0,GY+0.01,-101.9);
 const foamM=new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.75});
 window.__foam=[0,1,2].map(i=>{const f=new THREE.Mesh(new THREE.PlaneGeometry(160,0.25+i*0.1),foamM);f.rotation.x=-PI/2;f.position.set(0,GY+0.03,-12.3-i*1.8);S.add(f);return f});
 // beach umbrellas and towels
 const cols=['#e85d4a','#f2b33d','#3d8fd1','#f4f1ea','#2fa58a'];
 for(const[i,[x,z]]of[[-5.6,-8.2],[-2.2,-9.6],[2.6,-8.4],[6,-9.8],[-9,-9.4]].entries()){
   const c=mat({color:cols[i],roughness:.8});out.add(cyl(0.025,0.025,2,M.chrome,x,GY,z));
   const u=new THREE.Mesh(new THREE.ConeGeometry(1.0,0.45,10),c);u.position.set(x,GY+2.05,z);out.add(u);
   out.add(box(0.7,0.02,1.6,mat({color:cols[(i+2)%5],roughness:1}),x+0.6,GY,z+0.3))}
 // lifeguard tower
 {const tg=new THREE.Group();tg.position.set(-3.6,GY,-10.3);out.add(tg);const bl=mat({color:'#8fc7e0',roughness:.7});
  for(const sx of[-1,1])for(const sz of[-1,1])tg.add(box(0.1,1.4,0.1,M.white,sx*0.7,0,sz*0.6));
  tg.add(box(1.7,0.1,1.5,M.white,0,1.4,0));tg.add(box(1.4,1.1,1.2,bl,0,1.5,0.05));tg.add(box(1.8,0.08,1.6,M.white,0,2.6,0.05));
  tg.add(box(0.9,0.5,0.03,M.glass,0,1.9,-0.56));const rp=box(0.6,0.05,2.2,M.white,0,0.7,1.5);rp.rotation.x=0.6;tg.add(rp)}
 // cafe next door: one story, striped awning, sidewalk tables
 {const cg=new THREE.Group();cg.position.set(bx1+2.5,GY,-1.6);out.add(cg);
  const cw=4.6,cd=6.2;cg.add(box(cw,3.0,cd,mat({color:'#f7f2e8',roughness:.9}),0,0,0));
  cg.add(box(cw+0.2,0.25,cd+0.2,mat({color:'#2f6f73',roughness:.6}),0,3.0,0));
  cg.add(box(3.4,1.9,0.04,M.glass,0,0.25,-cd/2-0.02));cg.add(box(3.5,0.06,0.06,mat({color:'#2f6f73'}),0,2.2,-cd/2-0.04));
  const stripes=ctex(128,(g,s)=>{for(let i=0;i<8;i++){g.fillStyle=i%2?'#ffffff':'#2f8f8a';g.fillRect(i*s/8,0,s/8,s)}},null);
  const aw=new THREE.Mesh(new THREE.BoxGeometry(cw,0.05,1.3),mat({map:stripes,roughness:.9}));aw.position.set(0,2.45,-cd/2-0.6);aw.rotation.x=-0.35;cg.add(aw);
  const sign=ctex(256,(g,s)=>{g.fillStyle='#2f6f73';g.fillRect(0,0,s,s);g.fillStyle='#fff';g.font='bold 92px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('café',s/2,s/2+4)},null);
  const sg=new THREE.Mesh(new THREE.PlaneGeometry(1.3,0.5),new THREE.MeshBasicMaterial({map:sign}));sg.rotation.x=-PI/2;sg.position.set(0,3.26,-0.4);cg.add(sg);
  for(const[x,z]of[[-1.4,-4.6],[0.2,-4.9],[1.7,-4.5]]){cg.add(cyl(0.3,0.3,0.03,M.white,x,0.72,z));cg.add(cyl(0.025,0.025,0.72,M.black,x,0,z));
    cg.add(cyl(0.02,0.02,2.1,M.white,x,0,z));const u=new THREE.Mesh(new THREE.ConeGeometry(0.85,0.35,8),mat({color:'#f4f1ea',roughness:.9}));u.position.set(x,2.2,z);cg.add(u);
    for(const s of[-1,1])cg.add(box(0.36,0.45,0.36,mat({color:'#2f6f73',roughness:.7}),x+s*0.55,0,z))}}
 // houses across the side streets
 for(const[x,z,w,h,c]of[[-15,1,5,4.5,'#e9e1d4'],[-14,9,5.5,5.5,'#dfe6e6'],[13.5,6,5,4,'#efe4d0'],[12,-0.5,3.5,3.2,'#e4ddd2']]){
   out.add(box(w,h,5,mat({color:c,roughness:.95}),x,GY,z));out.add(box(w+0.3,0.2,5.3,mat({color:'#8b7b6b',roughness:.8}),x,GY+h,z))}
}
shade(out);

/* ---------- lights ---------- */
const hemi=new THREE.HemisphereLight('#dfe9f5','#a08f7a',0.5);S.add(hemi);
const sun=new THREE.DirectionalLight('#fff',2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:1,far:60});sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.025;
sun.target.position.set(0,0,0);S.add(sun,sun.target);
const fill=new THREE.PointLight('#ffe9cc',0,8,1.5);fill.position.set(0.3,2.4,0);S.add(fill); // recessed lights at night

/* ---------- furniture builders (origin = floor centre of the footprint, front = +z) ---------- */
function bookRow(g,cx,cy,c){let x=cx-c/2+0.02;const n=4+(rnd()*5|0);for(let i=0;i<n&&x<cx+c/2-0.04;i++){const w=0.025+rnd()*0.03,h=0.2+rnd()*0.09;const b=box(w,h,0.22,M.book[rnd()*M.book.length|0],x+w/2,cy,0.03);if(i===n-1&&rnd()<.5){b.rotation.z=-0.25;b.position.x+=0.03}g.add(b);x+=w+0.003}}
function shoes(g,cx,cy){for(let i=0;i<2;i++){const m=M.shoe[rnd()*3|0];for(const s of[-1,1])g.add(box(0.09,0.08,0.26,m,cx+(i?0.07:-0.07)+s*0.03,cy+0.005,0.02,0.03))}}
function cubeShelf(cols,rows,legH,fill,mode){
  const g=new THREE.Group(),o=0.038,i=0.015,c=0.335,dp=0.39,w=cols*c+(cols-1)*i+2*o,h=rows*c+(rows-1)*i+2*o,y0=legH;
  if(legH){g.add(box(w-0.02,0.045,dp-0.03,M.white,0,legH-0.045,0));for(const sx of[-1,1])for(const sz of[-1,1])g.add(cyl(0.022,0.018,legH-0.045,M.white,sx*(w/2-0.07),0,sz*(dp/2-0.06)))}
  g.add(box(w,o,dp,M.oakW,0,y0,0));g.add(box(w,o,dp,M.oakW,0,y0+h-o,0));
  g.add(box(o,h-2*o,dp,M.oakW,-w/2+o/2,y0+o,0));g.add(box(o,h-2*o,dp,M.oakW,w/2-o/2,y0+o,0));
  for(let k=1;k<cols;k++)g.add(box(i,h-2*o,dp-0.002,M.oakW,-w/2+o+k*c+(k-1)*i+i/2,y0+o,0));
  for(let k=1;k<rows;k++)g.add(box(w-2*o,i,dp-0.002,M.oakW,0,y0+o+k*c+(k-1)*i,0));
  seed=fill;
  for(let r=0;r<rows;r++)for(let k=0;k<cols;k++){const cx=-w/2+o+k*(c+i)+c/2,cy=y0+o+r*(c+i);const p=rnd();
    const basket=()=>{g.add(box(c-0.03,c-0.04,dp-0.05,M.basket,cx,cy,0,0.012));g.add(box(0.08,0.025,0.005,M.dark,cx,cy+c-0.1,dp/2-0.024))};
    if(mode==='shoes'){if(r===0)basket();else shoes(g,cx,cy)}
    else if(r<=1&&p<.75)basket();else if(p<.55)bookRow(g,cx,cy,c);else if(p<.7)g.add(box(0.12,0.1,0.12,M.white,cx,cy,0.02,0.03))}
  return{g,w,d:dp};
}
function sofa(){
  const g=new THREE.Group(),F=M.fabric,F2=M.fabric2,w=2.56,d=1.63,cw=0.93,ax=0.17,Dl=0.95,zb=-d/2,lx0=-w/2,lx1=w/2-cw;
  for(const[x,z]of[[lx0+0.06,zb+0.06],[lx0+0.06,zb+Dl-0.06],[w/2-0.06,zb+0.06],[w/2-0.06,d/2-0.06],[lx1,zb+Dl-0.06]])g.add(cyl(0.02,0.02,0.07,M.dark,x,0,z));
  g.add(box(lx1-lx0+0.06,0.27,Dl,F,(lx0+lx1)/2+0.03,0.07,zb+Dl/2,0.03));
  g.add(box(cw,0.27,d,F,w/2-cw/2,0.07,0,0.03));
  g.add(box(w,0.47,0.2,F,0,0.34,zb+0.1,0.06));
  g.add(box(ax,0.33,Dl,F,lx0+ax/2,0.34,zb+Dl/2,0.07));
  g.add(box(ax,0.33,d,F,w/2-ax/2,0.34,0,0.07));
  const sw=(lx1-(lx0+ax))/2,cz=zb+0.2+(Dl-0.2)/2;
  for(let k=0;k<2;k++){g.add(box(sw-0.012,0.13,Dl-0.21,F2,lx0+ax+sw*k+sw/2,0.34,cz,0.05));const b=box(sw-0.03,0.42,0.17,F2,lx0+ax+sw*k+sw/2,0.45,zb+0.29,0.07);b.rotation.x=-0.13;g.add(b)}
  g.add(box(cw-ax-0.02,0.13,d-0.21,F2,w/2-cw/2-ax/2,0.34,zb+0.2+(d-0.21)/2,0.05));
  {const b=box(cw-ax-0.04,0.42,0.17,F2,w/2-cw/2-ax/2,0.45,zb+0.29,0.07);b.rotation.x=-0.13;g.add(b)}
  return{g,w,d};
}
// queen Murphy bed in light oak: folds up into a cabinet, or down into a bed
const MUR={w:1.72,closed:0.45,open:2.55};
function murphy(){
  const g=new THREE.Group(),w=MUR.w,h=2.18;
  const cab=(gr,dz,dep)=>{gr.add(box(0.05,h,dep,M.murphy,-w/2+0.025,0,dz));gr.add(box(0.05,h,dep,M.murphy,w/2-0.025,0,dz));gr.add(box(w,0.05,dep,M.murphy,0,h-0.05,dz));gr.add(box(w,0.05,0.4,M.murphy,0,0,dz))};
  const closed=new THREE.Group();g.add(closed);cab(closed,0,MUR.closed);
  closed.add(box(w-0.1,h-0.12,0.04,M.murphy,0,0.06,MUR.closed/2-0.03));
  closed.add(box(w-0.1,0.02,0.01,M.dark,0,1.62,MUR.closed/2));
  for(const s of[-1,1])closed.add(box(0.02,0.14,0.02,M.chrome,s*0.3,1.5,MUR.closed/2+0.01));
  const open=new THREE.Group();g.add(open);const z0=-MUR.open/2;
  cab(open,z0+MUR.closed/2,MUR.closed);open.add(box(w-0.1,0.6,0.03,M.murphy,0,1.55,z0+0.03));
  open.add(box(w-0.1,0.3,2.1,M.murphy,0,0.12,z0+MUR.closed+1.05-0.1));
  for(const s of[-1,1])open.add(box(0.05,0.12,0.05,M.dark,s*(w/2-0.15),0,MUR.open/2-0.12));
  open.add(box(1.52,0.2,2.0,M.sheet,0,0.42,z0+MUR.closed+0.95,0.05));
  open.add(box(1.56,0.07,1.45,M.duvet,0,0.6,z0+MUR.closed+1.25,0.035));
  open.add(box(1.56,0.08,0.3,M.sheet,0,0.605,z0+MUR.closed+0.4,0.035));
  for(const s of[-1,1])open.add(box(0.62,0.13,0.4,M.sheet,s*0.36,0.62,z0+MUR.closed+0.22,0.06));
  g.userData.mur={closed,open};open.visible=false;
  return{g,w,d:MUR.closed};
}
function console43(){const s=cubeShelf(4,3,0.18,31),g=s.g,top=0.18+1.111;
  g.add(box(1.23,0.72,0.035,M.screen,0,top+0.07,-0.03,0.01));g.add(box(0.06,0.07,0.2,M.dark,-0.5,top,-0.02));g.add(box(0.06,0.07,0.2,M.dark,0.5,top,-0.02));
  return{g,w:s.w,d:s.d}}
function desk(){const g=new THREE.Group(),w=1.2,d=0.6,h=0.74;g.add(box(w,0.03,d,M.butcher,0,h-0.03,0));
  for(const s of[-1,1]){g.add(box(0.05,0.03,d-0.04,M.black,s*(w/2-0.08),0,0));g.add(box(0.05,h-0.06,0.05,M.black,s*(w/2-0.08),0.03,0));g.add(box(0.05,0.03,d-0.1,M.black,s*(w/2-0.08),h-0.06,0))}
  g.add(box(w-0.2,0.05,0.03,M.black,0,h-0.08,-d/2+0.06));
  g.add(box(0.6,0.36,0.03,M.screen,0,h+0.12,-0.18,0.01));g.add(box(0.04,0.14,0.04,M.black,0,h,-0.2));g.add(box(0.2,0.01,0.14,M.black,0,h,-0.2));
  g.add(box(0.42,0.015,0.13,M.dark,0,h,0.06,0.005));g.add(box(0.06,0.015,0.1,M.dark,0.3,h,0.07,0.005));
  g.add(cyl(0.05,0.05,0.12,M.white,-0.46,h,-0.16));return{g,w,d}}
function chair(){const g=new THREE.Group();for(let i=0;i<5;i++){const a=i/5*PI*2,l=box(0.28,0.03,0.04,M.white,Math.cos(a)*0.14,0.04,Math.sin(a)*0.14);l.rotation.y=-a;g.add(l);g.add(sph(0.025,M.dark,Math.cos(a)*0.27,0.025,Math.sin(a)*0.27))}
  g.add(cyl(0.025,0.025,0.36,M.chrome,0,0.06,0));
  const shell=new THREE.Mesh(new THREE.SphereGeometry(0.3,28,18,0,PI*2,0,PI*0.62),M.white);shell.scale.set(1,0.9,1);shell.rotation.x=PI+0.55;shell.position.set(0,0.66,0.03);shell.material.side=THREE.DoubleSide;g.add(shell);
  return{g,w:0.56,d:0.56}}
function plantStand(){const g=new THREE.Group();for(let i=0;i<4;i++){const a=i/4*PI*2+PI/4;g.add(box(0.03,0.7,0.03,M.bamboo,Math.cos(a)*0.13,0,Math.sin(a)*0.13))}
  g.add(box(0.3,0.02,0.3,M.white,0,0.66,0));g.add(box(0.3,0.02,0.3,M.white,0,0.18,0));g.add(cyl(0.1,0.08,0.16,M.pot,0,0.68,0,24));g.add(cyl(0.08,0.06,0.12,M.pot,0.05,0.2,0.03,20));
  seed=5;for(let i=0;i<16;i++){const a=rnd()*PI*2,r=rnd()*0.1,l=new THREE.Mesh(new THREE.SphereGeometry(0.08,12,8),i%3?M.leaf:M.leaf2);l.position.set(Math.cos(a)*r,0.9+rnd()*0.4,Math.sin(a)*r);l.scale.set(0.55,1.3,0.18);l.rotation.set(rnd()-.5,a,(rnd()-.5)*0.9);g.add(l)}
  for(let i=0;i<5;i++){const l=sph(0.05,M.leaf2,0.05+(rnd()-.5)*0.1,0.36+rnd()*0.1,0.03+(rnd()-.5)*0.1,0.6,1.2,0.2);g.add(l)}
  return{g,w:0.34,d:0.34}}
function cot(){const g=new THREE.Group(),w=1.24,d=0.81;
  for(const s of[-1,1]){const r=cyl(0.016,0.016,d,M.metal,0,0,0);r.rotation.x=PI/2;r.position.set(s*(w/2-0.02),0.18,0);g.add(r)}
  for(const s of[-1,1]){const r=cyl(0.016,0.016,w,M.metal,0,0,0);r.rotation.z=PI/2;r.position.set(0,0.18,s*(d/2-0.02));g.add(r)}
  for(const sx of[-1,1])for(const sz of[-1,1])g.add(cyl(0.015,0.02,0.18,M.metal,sx*(w/2-0.03),0,sz*(d/2-0.03)));
  g.add(box(w-0.02,0.06,d-0.02,M.cot,0,0.17,0,0.03));
  for(const s of[-1,1])g.add(box(w-0.04,0.1,0.1,M.cot,0,0.2,s*(d/2-0.06),0.05));g.add(box(0.1,0.1,d-0.1,M.cot,-w/2+0.06,0.2,0,0.05));
  return{g,w,d}}
function snuffle(){const g=new THREE.Group(),w=0.6,d=0.45;g.add(box(w,0.02,d,M.snuffle,0,0,0,0.008));seed=9;for(let i=0;i<34;i++)g.add(sph(0.03,i%4?M.snuffle:M.leaf2,(rnd()-.5)*(w-0.06),0.03,(rnd()-.5)*(d-0.06),1,0.7,1));return{g,w,d}}
function bowls(){const g=new THREE.Group(),w=0.52,d=0.28;for(const s of[-1,1]){g.add(box(0.03,0.3,d,M.panel,s*(w/2-0.03),0,0));}g.add(box(w,0.025,d,M.panel,0,0.28,0));
  for(const s of[-1,1]){const b=new THREE.Mesh(new THREE.CylinderGeometry(0.1,0.075,0.07,24,1,true),M.steel);b.material.side=THREE.DoubleSide;b.position.set(s*0.12,0.31,0);g.add(b);g.add(cyl(0.09,0.09,0.005,mat({color:'#7fb2cf',roughness:.05}),s*0.12,0.31,0))}
  return{g,w,d}}
function barTable(){const g=new THREE.Group(),w=1.2,d=0.4,h=1.02;for(let i=0;i<5;i++)g.add(box(w,0.025,d/5-0.008,M.brown,0,h-0.025,-d/2+d/10+i*d/5));
  for(const s of[-1,1]){for(const t of[-1,1]){const l=box(0.04,h-0.02,0.04,M.brown,s*(w/2-0.12),0,t*0.13);l.rotation.x=t*0.07;g.add(l)}g.add(box(0.04,0.04,d-0.08,M.brown,s*(w/2-0.12),0.25,0))}
  g.add(box(w-0.28,0.04,0.04,M.brown,0,0.25,0));return{g,w,d}}
function barStool(){const g=new THREE.Group(),s=0.42;for(const sx of[-1,1])for(const sz of[-1,1]){const l=box(0.035,0.75,0.035,M.brown,sx*0.17,0,sz*0.17);l.rotation.set(sz*0.05,0,-sx*0.05);g.add(l)}
  for(let i=0;i<4;i++)g.add(box(s,0.022,s/4-0.01,M.brown,0,0.74,-s/2+s/8+i*s/4));g.add(box(0.38,0.03,0.38,M.pad,0,0.765,0.01,0.012));
  g.add(box(0.035,0.42,0.035,M.brown,-0.17,0.76,-0.19));g.add(box(0.035,0.42,0.035,M.brown,0.17,0.76,-0.19));for(let i=0;i<3;i++)g.add(box(0.37,0.05,0.02,M.brown,0,0.86+i*0.1,-0.195));
  g.add(box(0.33,0.025,0.025,M.brown,0,0.3,0.17));return{g,w:s,d:s}}
// black floor lamp: straight pole, a hook over the top, one big globe bulb hanging
const lampLight=new THREE.PointLight('#ffc37a',0,7,1.4);
function lamp(){const g=new THREE.Group();g.add(cyl(0.13,0.14,0.02,M.black,0,0,-0.05,28));g.add(cyl(0.011,0.011,1.62,M.black,0,0.02,-0.05));
  const hook=new THREE.Mesh(new THREE.TorusGeometry(0.11,0.011,8,24,PI),M.black);hook.rotation.y=PI/2;hook.position.set(0,1.64,0.06);g.add(hook);
  g.add(cyl(0.011,0.011,0.12,M.black,0,1.52,0.17));g.add(cyl(0.03,0.03,0.06,M.black,0,1.46,0.17));
  g.add(sph(0.075,M.bulb,0,1.38,0.17,1,1.05,1));lampLight.position.set(0,1.36,0.17);g.add(lampLight);return{g,w:0.34,d:0.4}}
function runner(){const g=new THREE.Group(),w=0.7,d=3.0;const m=new THREE.Mesh(new THREE.BoxGeometry(w,0.01,d),M.runner);m.position.y=0.005;g.add(m);return{g,w,d}}
// Apollo: black with tan points, lying down, head up
let tail,head,DOG;
function dog(){const g=new THREE.Group(),F=M.fur,Tn=M.tan,sc=1.12,d=new THREE.Group();d.scale.setScalar(sc);g.add(d);
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(0.16,0.44,8,16),F);body.rotation.x=PI/2;body.position.set(0,0.17,-0.03);body.scale.set(1.08,1,1);d.add(body);
  d.add(sph(0.12,F,0,0.22,0.2,0.95,1,0.8));d.add(sph(0.07,Tn,0,0.2,0.3,0.9,1.1,0.5));
  for(const s of[-1,1]){const l=new THREE.Mesh(new THREE.CapsuleGeometry(0.045,0.26,6,10),F);l.rotation.x=PI/2;l.position.set(s*0.09,0.05,0.35);d.add(l);d.add(sph(0.05,Tn,s*0.09,0.04,0.5,1,0.7,1.3));
    d.add(sph(0.13,F,s*0.1,0.15,-0.25,0.8,1,1.2));d.add(sph(0.055,Tn,s*0.15,0.04,-0.06,1,0.6,1.5))}
  head=new THREE.Group();head.position.set(0,0.38,0.32);d.add(head);
  head.add(sph(0.125,F,0,0,0,1,0.92,1.02));
  const sn=box(0.12,0.1,0.16,Tn,0,-0.085,0.12,0.045);head.add(sn);head.add(box(0.13,0.05,0.12,F,0,-0.02,0.12,0.025));head.add(sph(0.028,M.nose,0,-0.01,0.205));
  for(const s of[-1,1]){head.add(sph(0.018,M.nose,s*0.055,0.035,0.105));head.add(sph(0.016,Tn,s*0.055,0.065,0.1,1.3,0.7,0.6));head.add(sph(0.03,Tn,s*0.075,-0.07,0.06,1,0.8,1));
    const e=sph(0.06,F,s*0.11,0.0,0.02,0.32,1,0.85);e.rotation.z=s*0.35;head.add(e)}
  tail=new THREE.Group();tail.position.set(0,0.2,-0.32);d.add(tail);const t=new THREE.Mesh(new THREE.CapsuleGeometry(0.032,0.3,6,8),F);t.rotation.x=-1.1;t.position.set(0,0.12,-0.1);tail.add(t);
  // standing / running pose
  const st=new THREE.Group();st.scale.setScalar(sc);g.add(st);st.visible=false;
  const b2=new THREE.Mesh(new THREE.CapsuleGeometry(0.15,0.42,8,16),F);b2.rotation.x=PI/2;b2.position.set(0,0.5,-0.02);b2.scale.set(1,1.05,1);st.add(b2);
  st.add(sph(0.12,F,0,0.52,0.22,0.9,1,0.8));st.add(sph(0.075,Tn,0,0.46,0.3,0.9,1.1,0.5));
  const legs=[];for(const[x,z,o]of[[-0.085,0.24,0],[0.085,0.24,PI],[-0.085,-0.24,PI],[0.085,-0.24,0]]){const p=new THREE.Group();p.position.set(x,0.46,z);st.add(p);
    const l=new THREE.Mesh(new THREE.CapsuleGeometry(0.042,0.3,6,10),F);l.position.y=-0.2;p.add(l);p.add(sph(0.05,Tn,0,-0.4,0.02,1,0.7,1.3));p.add(sph(0.044,Tn,0,-0.3,0,1,1,1));p.userData.o=o;legs.push(p)}
  const h2=new THREE.Group();h2.position.set(0,0.7,0.36);st.add(h2);
  h2.add(sph(0.125,F,0,0,0,1,0.92,1.02));h2.add(box(0.12,0.1,0.16,Tn,0,-0.085,0.12,0.045));h2.add(box(0.13,0.05,0.12,F,0,-0.02,0.12,0.025));h2.add(sph(0.028,M.nose,0,-0.01,0.205));
  for(const s of[-1,1]){h2.add(sph(0.018,M.nose,s*0.055,0.035,0.105));h2.add(sph(0.016,Tn,s*0.055,0.065,0.1,1.3,0.7,0.6));h2.add(sph(0.03,Tn,s*0.075,-0.07,0.06,1,0.8,1));const e=sph(0.06,F,s*0.11,0.0,0.02,0.32,1,0.85);e.rotation.z=s*0.35;h2.add(e)}
  const t2=new THREE.Group();t2.position.set(0,0.56,-0.32);st.add(t2);const tt=new THREE.Mesh(new THREE.CapsuleGeometry(0.032,0.3,6,8),F);tt.rotation.x=-0.6;tt.position.set(0,0.1,-0.12);t2.add(tt);
  DOG={lie:d,stand:st,legs,head:h2,tail:t2};
  return{g,w:0.56,d:1.1}}

/* ---------- a few more pieces for the puzzle ---------- */
M.rug=mat({map:ctex(256,(g,s)=>{g.fillStyle='#d9c6a2';g.fillRect(0,0,s,s);for(let r=s/2;r>4;r-=9){g.strokeStyle=r%27<9?'rgba(120,96,60,.45)':'rgba(255,248,230,.35)';g.lineWidth=3;g.beginPath();g.arc(s/2,s/2,r,0,PI*2);g.stroke()}},null),roughness:1});
M.ball=mat({color:'#d6e04a',roughness:.8});M.rope=mat({color:'#d6453b',roughness:.9});
function rug(){const g=new THREE.Group();const m=new THREE.Mesh(new THREE.CylinderGeometry(0.8,0.8,0.012,48),M.rug);m.position.y=0.006;g.add(m);return{g,w:1.6,d:1.6}}
function coffee(){const g=new THREE.Group();g.add(cyl(0.4,0.4,0.035,M.butcher,0,0.4,0,40));
  for(let i=0;i<3;i++){const a=i/3*PI*2,l=cyl(0.015,0.012,0.42,M.black,Math.cos(a)*0.24,0,Math.sin(a)*0.24,8);l.rotation.set(Math.sin(a)*0.15,0,-Math.cos(a)*0.15);g.add(l)}
  g.add(cyl(0.06,0.05,0.1,M.white,0.12,0.435,-0.05));return{g,w:0.8,d:0.8}}
function armchair(){const g=new THREE.Group(),w=0.82,d=0.82;
  for(const sx of[-1,1])for(const sz of[-1,1])g.add(cyl(0.02,0.015,0.1,M.brown,sx*(w/2-0.07),0,sz*(d/2-0.07),8));
  g.add(box(w-0.06,0.26,d-0.04,M.fabric2,0,0.1,0,0.04));g.add(box(w-0.32,0.13,d-0.22,M.fabric,0,0.36,0.07,0.05));
  g.add(box(w,0.48,0.18,M.fabric2,0,0.32,-d/2+0.09,0.06));for(const s of[-1,1])g.add(box(0.15,0.27,d,M.fabric2,s*(w/2-0.075),0.32,0,0.05));
  return{g,w,d}}
function toys(){const g=new THREE.Group();g.add(cyl(0.2,0.17,0.26,M.basket,0,0,0,24));
  g.add(sph(0.065,M.ball,0.06,0.27,0.03));g.add(sph(0.065,M.ball,-0.07,0.25,-0.05));
  const r=new THREE.Mesh(new THREE.TorusGeometry(0.08,0.022,8,16),M.rope);r.position.set(-0.02,0.3,0.08);r.rotation.x=1.1;g.add(r);return{g,w:0.42,d:0.42}}

/* ---------- catalogue ---------- */
const CAT=[
 ['sofa','Loveseat with chaise','Gray fabric. Bought Nov 2026.',sofa],
 ['murphy','Queen Murphy bed','Light oak. Fold it down with the button.',murphy],
 ['console','Cube shelf, 4×3 + TV','White-stained oak, woven baskets. Jul 2026.',console43],
 ['tall','Cube shelf, 2×4','White-stained oak. Books and baskets.',()=>cubeShelf(2,4,0,17)],
 ['shoe','Cube shelf, 4×2','By the door. Shoes up top, baskets below.',()=>cubeShelf(4,2,0.18,23,'shoes')],
 ['desk','Workbench desk','Butcher-block top, black steel frame.',desk],
 ['chair','Swivel chair','White shell. Aug 2026.',chair],
 ['cot','Elevated dog bed','Apollo\'s spot. Drop him on it.',cot],
 ['apollo','Apollo','Very good dog. Not furniture.',dog],
 ['bowls','Raised dog bowls','Food and water, by the door.',bowls],
 ['snuffle','Snuffle mat','Blue, Nov 2026. Apollo approved.',snuffle],
 ['plant','Bamboo plant stand','Two plants. Aug 2026.',plantStand],
 ['lamp','Globe floor lamp','Black, one big bulb.',lamp],
 ['runner','Kitchen runner','Woven, along the counters.',runner],
 ['bartable','Outdoor bar table','Light brown. On the balcony.',barTable],
 ['stool','Outdoor bar stool','Gray seat pad. On the balcony.',barStool],
 ['rug','Round jute rug','Soft and flat. Apollo can run on it.',rug],
 ['coffee','Round coffee table','Butcher block on three legs.',coffee],
 ['armchair','Armchair','Gray, matches the loveseat.',armchair],
 ['toys','Toy basket','Tennis balls and a rope.',toys]
];
const FLAT=new Set(['runner','snuffle','rug']);
const items=CAT.map(([id,label,note,fn])=>{const b=fn();const g=shade(b.g,id!=='runner');S.add(g);
  const it={id,label,note,g,w:b.w,d:b.d,x:0,z:0,r:0,on:true,open:false,flat:FLAT.has(id),hop:0,base:0};g.userData.item=it;return it});
const byId=Object.fromEntries(items.map(i=>[i.id,i]));

/* ---------- layouts: [x, z, degrees, open] ---------- */
const P={
 jack:{tall:[-1.93,-2.6,90],console:[-1.93,-1.38,90],murphy:[-1.9,0.3,90],shoe:[-1.93,1.9,90],lamp:[-1.83,2.84,90],cot:[-1.25,0.35,90],apollo:[-1.25,0.32,-10],
   desk:[-1.15,-2.74,0],chair:[-1.15,-2.15,180],plant:[-0.37,-2.85,0],sofa:[0.25,-0.25,-90],runner:[1.15,-0.75,0],bowls:[-0.45,2.88,0],snuffle:[0.45,1.95,20],bartable:[0.6,-4.03,0],stool:[0.6,-3.6,180]},
 bed:{tall:[-1.93,-2.6,90],console:[-1.93,-1.38,90],murphy:[-0.83,0.5,90,1],shoe:[-1.93,2.15,90],lamp:[0.6,2.84,90],cot:[-0.6,2.32,0],apollo:[-0.6,2.32,80],
   desk:[-1.15,-2.74,0],chair:[-1.15,-2.15,180],plant:[-1.6,-3.7,0],sofa:[0.45,-1.65,-90],runner:[1.15,-0.75,0],bowls:[-0.45,2.88,0],snuffle:[1.0,1.95,20],bartable:[0.6,-4.03,0],stool:[0.6,-3.6,180]},
 party:{tall:[-1.93,-2.6,90],console:[-1.93,-1.38,90],murphy:[-1.9,0.3,90],shoe:[-1.93,1.9,90],lamp:[-0.9,-2.0,90],cot:[-1.4,-0.9,90],apollo:[-1.4,-0.92,-10],
   desk:[-1.15,-2.74,0],chair:[-1.15,-2.15,180],plant:[-0.37,-2.85,0],sofa:[0.2,-1.2,-90],runner:[1.15,-0.75,0],bowls:[-0.45,2.88,0],snuffle:[0.45,1.0,20],bartable:[0.6,-4.03,0],stool:[0.6,-3.6,180]}
};

/* ---------- layout logic ---------- */
function aabb(it){const s=Math.abs(Math.sin(it.r)),c=Math.abs(Math.cos(it.r)),hw=c*it.w/2+s*it.d/2,hd=s*it.w/2+c*it.d/2;return{x0:it.x-hw,x1:it.x+hw,z0:it.z-hd,z1:it.z+hd,hw,hd}}
const hits=(a,b)=>a.x0<b.x1-0.01&&a.x1>b.x0+0.01&&a.z0<b.z1-0.01&&a.z1>b.z0+0.01;
const pair=(a,b)=>(a.id==='apollo'&&b.id==='cot')||(a.id==='cot'&&b.id==='apollo');
function clashes(it){if(it.flat||!it.on)return[];const a=aabb(it),o=[];for(const b of items)if(b!==it&&b.on&&!b.flat&&b.id!=='apollo'&&hits(a,aabb(b)))o.push(b.label.toLowerCase());if(hits(a,KIT))o.push('the kitchen');if(hits(a,CLOSET))o.push('the closet');return o}
function regionAt(x,z){return z<Z0-0.05?BAL:(z>Z1+0.05&&x<HX)?HALL:ROOM}
function clampIt(it,Rg){const b=aabb(it);
  it.x=Rg.x1-Rg.x0<2*b.hw?(Rg.x0+Rg.x1)/2:Math.min(Math.max(it.x,Rg.x0+b.hw),Rg.x1-b.hw);
  it.z=Rg.z1-Rg.z0<2*b.hd?(Rg.z0+Rg.z1)/2:Math.min(Math.max(it.z,Rg.z0+b.hd),Rg.z1-b.hd)}
function onCot(it){if(it.id!=='apollo')return 0;for(const[id,h]of[['cot',0.2],['sofa',0.42],['armchair',0.42]]){const c=byId[id];if(!c.on||c.drop>0)continue;const a=aabb(c);if(it.x>a.x0+0.05&&it.x<a.x1-0.05&&it.z>a.z0+0.05&&it.z<a.z1-0.05)return h}return 0}
function place(it,lift){it.base=onCot(it);it.g.position.set(it.x,lift+it.base,it.z);it.g.rotation.y=it.r;it.g.visible=it.on;
  if(it.id==='cot'){const a=byId.apollo;if(a)place(a,0)}}
function setOpen(it,open){if(it.id!=='murphy'||it.open===open)return;const nd=open?MUR.open:MUR.closed,dd=(nd-it.d)/2;it.open=open;it.d=nd;it.x+=Math.sin(it.r)*dd;it.z+=Math.cos(it.r)*dd;
  const m=it.g.userData.mur;m.open.visible=open;m.closed.visible=!open}
const layout=()=>items.map(i=>[i.id,+i.x.toFixed(3),+i.z.toFixed(3),Math.round(i.r/DEG),i.on?1:0,i.open?1:0]);
function setLayout(L){if(!Array.isArray(L))return false;let n=0;for(const e of L){if(!Array.isArray(e))continue;const it=byId[e[0]];if(!it)continue;const x=+e[1],z=+e[2],r=+e[3];if(![x,z,r].every(Number.isFinite))continue;
  it.r=(Math.round(r/45)*45)*DEG;if(it.id==='murphy'){setOpen(it,false);}it.x=x;it.z=z;
  if(it.id==='murphy'&&e[5]===1){it.open=true;it.d=MUR.open;const m=it.g.userData.mur;m.open.visible=true;m.closed.visible=false}
  it.on=e[4]!==0;clampIt(it,regionAt(it.x,it.z));n++}
  items.forEach(i=>place(i,0));return n>0}
function preset(name){if(name==='empty')return items.map(i=>{const v=P.jack[i.id];return i.id==='apollo'?[i.id,0.2,0.6,180,1,0]:[i.id,v[0],v[1],v[2],0,0]});const p=P[name];return items.map(i=>{const v=p[i.id]||P.jack[i.id];return[i.id,v[0],v[1],v[2],1,v[3]||0]})}

const inch=m=>{const t=Math.round(m/0.0254);return t>=24?`${Math.floor(t/12)}′${t%12?` ${t%12}″`:''}`:`${t}″`};
function toast(){}

/* ---------- camera: fit the room into the part of the hero that isn't text ---------- */
let view='doll',tw=null;const camBase=new V3(),camT=new V3();let camAz=0,parX=0,parT=0;
const FIT=[];for(const x of[X0-0.1,X1+0.1])for(const[y,z]of[[0,BAL.z0-0.1],[1.07,BAL.z0-0.1],[0,Z1+0.15],[H*0.25,Z1+0.15]])FIT.push(new V3(x,y,z));
function band(){const a=cam.aspect;return a<0.9?{x0:-0.95,x1:0.95,y0:-0.98,y1:-0.16,el:1.0,az:0.16}:a<1.25?{x0:-0.2,x1:0.95,y0:-0.9,y1:0.55,el:0.9,az:0.3}:{x0:0.04,x1:0.96,y0:-0.94,y1:0.84,el:0.8,az:0.3}}
function viewPose(){const b=band(),dir=new V3(Math.sin(b.az)*Math.cos(b.el),Math.sin(b.el),Math.cos(b.az)*Math.cos(b.el));camAz=b.az;
  let t=new V3(0,0,(BAL.z0+Z1)/2),d=10;const q=new V3();
  for(let k=0;k<10;k++){cam.position.copy(t).addScaledVector(dir,d);cam.lookAt(t);cam.updateMatrixWorld();
    let x0=9,x1=-9,y0=9,y1=-9;for(const c of FIT){q.copy(c).project(cam);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y)}
    const s=Math.max((x1-x0)/(b.x1-b.x0),(y1-y0)/(b.y1-b.y0));
    const up=new V3(0,1,0).applyQuaternion(cam.quaternion),rt=new V3(1,0,0).applyQuaternion(cam.quaternion),hh=Math.tan(cam.fov*DEG/2)*d,hw=hh*cam.aspect;
    t.addScaledVector(up,((y0+y1)/2-(b.y0+b.y1)/2)*hh).addScaledVector(rt,((x0+x1)/2-(b.x0+b.x1)/2)*hw);t.y=0;d*=s}
  return{p:t.clone().addScaledVector(dir,d),t,d}}
function setView(){cam.fov=cam.aspect<0.9?44:34;cam.updateProjectionMatrix();const p=viewPose();camBase.copy(p.p);camT.copy(p.t);ctl.target.copy(p.t);cam.position.copy(p.p);cam.lookAt(p.t)}
function camTick(dt){parX+=(parT-parX)*Math.min(1,dt*3);const off=camBase.clone().sub(camT);off.applyAxisAngle(new V3(0,1,0),parX*0.07);cam.position.copy(camT).add(off);cam.lookAt(camT)}
HERO.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=HERO.getBoundingClientRect();parT=((e.clientX-r.left)/r.width-0.5)*2});
HERO.addEventListener('pointerleave',()=>parT=0);

/* ---------- time of day ---------- */
const KF=[ // t, skyTop, skyBottom, sun colour, sun, hemi, lamps, azimuth, elevation, label, ground
 [0,'#86b6e4','#f5dcc0','#ffd8a6',2.6,0.3,0,-0.85,0.32,'Morning','#7f8f6c'],
 [0.32,'#4c8ad8','#cde2f6','#fff3e3',2.8,0.38,0,-0.25,0.95,'Midday','#8c9a77'],
 [0.62,'#6585c3','#ffb46e','#ffad62',2.6,0.5,0.35,0.62,0.24,'Golden hour','#86865f'],
 [0.8,'#273768','#e47d68','#ff8758',1.0,0.32,1.0,0.85,0.05,'Sunset','#4d4c48'],
 [1,'#050a1a','#16203f','#9db0ff',0.35,0.15,1.5,0.5,0.6,'Night','#1d2124']];
const cA=new THREE.Color(),cB=new THREE.Color(),WHITE=new THREE.Color('#ffffff');
const lc=(a,b,f)=>cA.set(a).lerp(cB.set(b),f).clone();
function setTime(t){let i=0;while(i<KF.length-2&&t>KF[i+1][0])i++;const a=KF[i],b=KF[i+1],f=Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0])));const L=(x,y)=>x+(y-x)*f;
  sky.material.uniforms.top.value.copy(lc(a[1],b[1],f));sky.material.uniforms.bot.value.copy(lc(a[2],b[2],f));
  sun.color.copy(lc(a[3],b[3],f));sun.intensity=L(a[4],b[4]);hemi.intensity=L(a[5],b[5]);hemi.color.copy(lc(a[1],b[1],f)).lerp(WHITE,0.6);
  groundM.color.copy(lc(a[10],b[10],f));
  const li=L(a[6],b[6]);lampLight.intensity=li*1.7;M.bulb.emissiveIntensity=li*2.2;M.strip.emissiveIntensity=li*1.6;fill.intensity=li*0.45;
  const env=Math.max(0.1,0.32-t*0.22);for(const m of MATS)m.envMapIntensity=env;
  const az=L(a[7],b[7]),el=L(a[8],b[8]),r=25;sun.position.set(Math.sin(az)*Math.cos(el)*r,Math.sin(el)*r+0.5,-Math.cos(az)*Math.cos(el)*r);
  R.toneMappingExposure=t>0.8?1.0+0.25*(t-0.8)/0.2:0.95;}

/* ---------- the game: five pieces, five spots ---------- */
const ray2=new THREE.Raycaster();
const SUN=(()=>{const az=-0.51,el=0.67;return new V3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)).normalize()})(); // morning sun
function sunAt(x,z){ray2.set(new V3(x,0.3,z),SUN);ray2.far=40;return!ray2.intersectObjects(casters,false).length}
function inSun(it){const a=aabb(it),ix=(a.x1-a.x0)*0.3,iz=(a.z1-a.z0)*0.3;let n=0;for(const[x,z]of[[it.x,it.z],[it.x-ix,it.z-iz],[it.x+ix,it.z-iz],[it.x-ix,it.z+iz],[it.x+ix,it.z+iz]])n+=sunAt(x,z);return n>=3}
function clearance(){const obs=items.filter(o=>o.on&&!o.flat&&o.id!=='apollo').map(aabb).concat([KIT]);let best={r:0,x:0,z:0};
  for(let x=X0+0.1;x<X1;x+=0.15)for(let z=Z0+0.1;z<Z1;z+=0.15){let r=Math.min(x-X0,X1-x,z-Z0,Z1-z);
    for(const a of obs){const dx=Math.max(a.x0-x,0,x-a.x1),dz=Math.max(a.z0-z,0,z-a.z1);r=Math.min(r,Math.hypot(dx,dz));if(r<=best.r)break}
    if(r>best.r)best={r,x,z}}return best}
let clear={r:0,x:0,z:0};

// five spots, five pieces, three wishes. Apollo reacts to every drop
const SPOTS=[
 {id:'sun',label:'Sunny spot',x0:X0,x1:1.45,z0:Z0,z1:-1.25},
 {id:'wall',label:'Long wall',x0:X0,x1:-0.5,z0:-1.15,z1:1.35},
 {id:'mid',label:'Middle',x0:-0.4,x1:1.45,z0:-1.15,z1:1.35},
 {id:'door',label:'By the door',x0:-0.92,x1:X1,z0:1.45,z1:Z1},
 {id:'bal',label:'Balcony',x0:X0,x1:X1,z0:BAL.z0,z1:BAL.z1}];
const VIEW=new Set(['sofa','armchair','cot','snuffle']),FLOP=new Set(['cot','sofa','armchair']);
function pose(it,s){const h=it.d/2+0.04;
  if(s.id==='sun')return VIEW.has(it.id)?{x:-0.2,z:-2.05,r:PI}:{x:it.id==='desk'?-1.15:-0.4,z:Z0+h,r:0};
  if(s.id==='wall')return{x:X0+h,z:0.1,r:PI/2};
  if(s.id==='mid')return{x:0.55,z:0.1,r:-PI/2};
  if(s.id==='door')return{x:0.3,z:Z1-h,r:PI};
  return VIEW.has(it.id)?{x:0,z:(BAL.z0+BAL.z1)/2,r:PI}:{x:0,z:(BAL.z0+BAL.z1)/2,r:0}}
const spotG=new THREE.Group();S.add(spotG);const spotHits=[];
for(const s of SPOTS){s.cx=(s.x0+s.x1)/2;s.cz=(s.z0+s.z1)/2;const w=s.x1-s.x0-0.12,d=s.z1-s.z0-0.12;s.w=w+0.12;s.d=d+0.12;
  const g=new THREE.Group();g.position.set(s.cx,0.02,s.cz);spotG.add(g);
  s.fm=new THREE.MeshBasicMaterial({color:'#2f7bff',transparent:true,opacity:0.1,depthWrite:false});
  const f=new THREE.Mesh(new THREE.PlaneGeometry(w,d),s.fm);f.rotation.x=-PI/2;g.add(f);
  s.edgeM=new THREE.MeshBasicMaterial({color:'#2f7bff',transparent:true,opacity:0.9,depthWrite:false});
  const e=0.04;for(const[a,b,c,dd]of[[w,e,0,-d/2+e/2],[w,e,0,d/2-e/2],[e,d,-w/2+e/2,0],[e,d,w/2-e/2,0]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(a,b),s.edgeM);m.rotation.x=-PI/2;m.position.set(c,0.001,dd);g.add(m)}
  const tx=ctex(512,(c,z)=>{c.clearRect(0,0,z,z);c.font='800 74px Manrope,system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.lineWidth=14;c.strokeStyle='rgba(255,255,255,.95)';c.strokeText(s.label,z/2,z/2);c.fillStyle='#1d4fb8';c.fillText(s.label,z/2,z/2)},null);
  s.lm=new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false});const lb=new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.5),s.lm);lb.rotation.x=-PI/2;lb.position.y=0.004;g.add(lb);
  f.userData.spot=s;spotHits.push(f);s.g=g}
function syncPairs(){for(const[a,b,gap]of[['desk','chair',0.2],['bartable','stool',0.25]]){const A=byId[a],B=byId[b];B.on=A.on;if(A.on){B.x=A.x+Math.sin(A.r)*(A.d/2+gap);B.z=A.z+Math.cos(A.r)*(A.d/2+gap);B.r=A.r+PI;B.g.scale.copy(A.g.scale)}place(B,A.on?A.g.position.y-A.base:0)}}

/* sound: tiny synth, starts on the first tap */
let AC=null;
function tone(f0,f1,dur,type='sine',vol=0.2,when=0){if(!AC)return;const t=AC.currentTime+when,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.012);g.gain.exponentialRampToValueAtTime(0.0001,t+dur);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+dur+0.05)}
const SFX={plop:()=>{tone(320,70,0.22,'sine',0.35);tone(900,500,0.05,'triangle',0.06)},
  ding:()=>{[660,880,1320].forEach((f,i)=>tone(f,f,0.28,'triangle',0.16,i*0.09))},
  fail:()=>{tone(392,370,0.3,'sawtooth',0.06);tone(370,349,0.3,'sawtooth',0.06,0.3);tone(349,240,0.7,'sawtooth',0.07,0.6)},
  woof:()=>{tone(260,140,0.1,'square',0.08);tone(240,120,0.12,'square',0.08,0.14)},
  win:()=>{[523,659,784,1047,1319].forEach((f,i)=>tone(f,f,0.35,'triangle',0.15,i*0.11))}};
addEventListener('pointerdown',()=>{if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(_){}}else if(AC.state==='suspended')AC.resume()},{capture:true});

/* juice: confetti and dust puffs */
const FX=new THREE.Group();S.add(FX);const parts=[];
const cmats=['#ff5d5d','#ffc23d','#3dc1ff','#4fd17a','#b77bff','#ffffff'].map(c=>new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));
const cgeo=new THREE.PlaneGeometry(0.07,0.04),pgeo=new THREE.SphereGeometry(0.08,8,6),pmat=new THREE.MeshBasicMaterial({color:'#f6f2ea',transparent:true,opacity:0.5,depthWrite:false});
function confetti(x,z,n=70){for(let i=0;i<n;i++){const m=new THREE.Mesh(cgeo,cmats[i%cmats.length]);m.position.set(x+(Math.random()-.5)*0.4,0.6,z+(Math.random()-.5)*0.4);FX.add(m);
  const a=Math.random()*PI*2,sp=1+Math.random()*2.2;parts.push({m,vx:Math.cos(a)*sp,vy:3+Math.random()*3,vz:Math.sin(a)*sp,sx:Math.random()*12,sz:Math.random()*12,life:2.2,conf:true})}}
function puff(x,z,r){for(let i=0;i<10;i++){const m=new THREE.Mesh(pgeo,pmat.clone());const a=i/10*PI*2;m.position.set(x+Math.cos(a)*r,0.06,z+Math.sin(a)*r);FX.add(m);parts.push({m,vx:Math.cos(a)*1.2,vy:0.3,vz:Math.sin(a)*1.2,life:0.6,puff:true})}}
function fxTick(dt){for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.life-=dt;
  if(p.conf){p.vy-=9*dt;p.vx*=0.985;p.vz*=0.985;if(p.vy<-1.2)p.vy=-1.2;p.m.rotation.x+=p.sx*dt;p.m.rotation.z+=p.sz*dt}else{p.vx*=0.9;p.vz*=0.9;p.m.scale.setScalar(1+(0.6-p.life)*3);p.m.material.opacity=Math.max(0,p.life/0.6*0.5)}
  p.m.position.x+=p.vx*dt;p.m.position.y=Math.max(0.01,p.m.position.y+p.vy*dt);p.m.position.z+=p.vz*dt;
  if(p.life<=0){FX.remove(p.m);parts.splice(i,1)}}}
let shake=0;
function landTick(dt,t){for(const it of items){if(!it.on||it.id==='apollo')continue;
  if(it.drop>0){it.drop=Math.max(0,it.drop-dt*2.6);const y=1.6*it.drop*it.drop;place(it,y);if(it.drop===0){it.land=0.001;SFX.plop();puff(it.x,it.z,Math.max(it.w,it.d)/2);shake=0.12;if(it.onLand){const f=it.onLand;it.onLand=null;f()}}}
  if(it.land>0){it.land+=dt;const k=it.land,s=1-0.32*Math.exp(-6*k)*Math.cos(18*k);const sq=it.sq||1;it.g.scale.set(sq/Math.sqrt(s),s*(2-sq),sq/Math.sqrt(s));if(k>1.2){it.land=0;it.g.scale.set(sq,2-sq,sq)}}
  if(it.wedge)it.g.rotation.z=Math.sin(t*9)*0.025;
  if(it.id==='desk'||it.id==='bartable')syncPairs()}}

// the real setup: Jack's actual furniture where it actually is
function real(){for(const sp of SPOTS)sp.g.visible=false;
  for(const it of items){if(it.id==='apollo')continue;const v=P.jack[it.id];it.on=!!v;if(v){it.x=v[0];it.z=v[1];it.r=v[2]*DEG}it.g.scale.set(1,1,1);place(it,0)}
  const a=byId.apollo;a.x=-1.25;a.z=0.32;a.r=-10*DEG;dogB.mode='rest';dogB.lie=true;dogB.t=4}
/* speech bubble */
let bubT=0;const bub=$('studio-bub'),bv=new V3();
function say(t,d){bub.textContent=t;bub.hidden=false;bubT=d||2.2;bub.classList.remove('pop');void bub.offsetWidth;bub.classList.add('pop')}

/* Apollo's brain: wander, nap on his bed, visit bowls, sniff the mat, zoomies */
const dogB={mode:'rest',t:2,q:[],goal:null,run:false,lie:true,ang:0,zc:null,rad:1,phase:0,speed:0,stuck:0};
function blockedAt(x,z,r,ign){const Rg=regionAt(x,z);
  if(x<Rg.x0+r||x>Rg.x1-r||z<Rg.z0+r||z>Rg.z1-r){const gateB=Math.abs(z-Z0)<r+0.06&&x>SL[0]+r&&x<SL[1]-r,gateH=Math.abs(z-Z1)<r+0.06&&x>X0+r&&x<HX-r;if(!(gateB||gateH))return true}
  for(const o of items){if(!o.on||o.flat||o.id==='apollo'||o.id===ign)continue;const a=aabb(o);if(x>a.x0-r&&x<a.x1+r&&z>a.z0-r&&z<a.z1+r)return true}
  for(const a of[KIT,CLOSET])if(x>a.x0-r&&x<a.x1+r&&z>a.z0-r&&z<a.z1+r)return true;return false}
function route(tx,tz){const dg=byId.apollo,from=regionAt(dg.x,dg.z),to=regionAt(tx,tz),q=[],bx=(SL[0]+SL[1])/2,hx=(X0+HX)/2;
  if(from===BAL&&to!==BAL)q.push([bx,Z0-0.3],[bx,Z0+0.5]);if(from===HALL&&to!==HALL)q.push([hx,Z1+0.3],[hx,Z1-0.5]);
  if(to===BAL&&from!==BAL)q.push([bx,Z0+0.5],[bx,Z0-0.3]);if(to===HALL&&from!==HALL)q.push([hx,Z1-0.5],[hx,Z1+0.3]);q.push([tx,tz]);return q}
function goTo(x,z,goal,run,ign){dogB.ign=ign||null;dogB.q=route(x,z);dogB.goal=goal;dogB.mode='walk';dogB.run=run??Math.random()<0.25;dogB.stuck=0}
function startZoom(force){if(clear.r<0.9&&!force)return false;const rad=Math.max(0.45,Math.min(clear.r-0.4,1.0));dogB.rad=rad;dogB.zc={x:clear.x,z:clear.z};goTo(clear.x,clear.z+rad,'zoom',true);return true}
function pickPlan(){const c=byId.cot,b=byId.bowls,sn=byId.snuffle,r=Math.random();
  if(c.on&&r<0.3){goTo(c.x,c.z,'cot');return}
  if(b.on&&r<0.44){goTo(b.x+Math.sin(b.r)*0.5,b.z+Math.cos(b.r)*0.5,'bowls');return}
  if(sn.on&&r<0.54){goTo(sn.x,sn.z,'sniff');return}
  if(r<0.7&&startZoom())return;
  for(let i=0;i<30;i++){const Rg=Math.random()<0.15?BAL:ROOM,x=Rg.x0+0.4+Math.random()*(Rg.x1-Rg.x0-0.8),z=Rg.z0+0.4+Math.random()*(Rg.z1-Rg.z0-0.8);if(!blockedAt(x,z,0.32)){goTo(x,z,'wander');return}}
  dogB.mode='rest';dogB.t=1.5}
function arrive(){const g=dogB.goal;
  if(g==='flop'){dogB.mode='rest';dogB.lie=true;dogB.t=4+Math.random()*3;return}
  if(g==='zoom'){dogB.mode='zoom';dogB.t=4.5;dogB.ang=0;return}
  if(g==='cot'){dogB.mode='rest';dogB.lie=true;dogB.t=6+Math.random()*6;if(Math.random()<0.4)say(inSun(byId.cot)?'Warm spot.':'Nap time.');return}
  if(g==='bowls'){dogB.mode='eat';dogB.t=2.5;return}
  if(g==='sniff'){dogB.mode='eat';dogB.t=3;return}
  dogB.mode='rest';dogB.lie=Math.random()<0.5;dogB.t=1.2+Math.random()*3}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function dogTick(dt,t){const dg=byId.apollo;if(!dg.on)return;let moving=0;
  if(drag&&drag.it===dg){dogB.mode='held'}
  else if(dogB.mode==='held'){dogB.mode='rest';dogB.t=2}
  else if(dogB.mode==='rest'||dogB.mode==='eat'){dogB.t-=dt;if(dogB.t<=0)pickPlan()}
  else if(dogB.mode==='sulk'){dg.r+=wrap(PI-dg.r)*Math.min(1,dt*6);dogB.t-=dt;if(dogB.t<=0){dogB.mode='rest';dogB.t=1}}
  else if(dogB.mode==='walk'){const[tx,tz]=dogB.q[0],dx=tx-dg.x,dz=tz-dg.z,d=Math.hypot(dx,dz);
    if(d<0.08){dogB.q.shift();if(!dogB.q.length)arrive()}
    else{const sp=dogB.run?2.1:0.95,st=Math.min(d,sp*dt),nx=dg.x+dx/d*st,nz=dg.z+dz/d*st,ign=dogB.ign||(dogB.goal==='cot'?'cot':dogB.goal==='bowls'?'bowls':null);
      if(blockedAt(nx,nz,0.22,ign)&&!blockedAt(dg.x,dg.z,0.22,ign)){if(!blockedAt(nx,dg.z,0.22,ign)){dg.x=nx;moving=sp}else if(!blockedAt(dg.x,nz,0.22,ign)){dg.z=nz;moving=sp}else{dogB.stuck+=dt;if(dogB.stuck>0.35){dogB.mode='rest';dogB.lie=false;dogB.t=0.5}}}
      else{dg.x=nx;dg.z=nz;moving=sp;dg.r+=wrap(Math.atan2(dx,dz)-dg.r)*Math.min(1,dt*9)}}}
  else if(dogB.mode==='zoom'){const sp=2.6;dogB.ang+=dt*sp/dogB.rad;dg.x=dogB.zc.x+Math.sin(dogB.ang)*dogB.rad;dg.z=dogB.zc.z+Math.cos(dogB.ang)*dogB.rad;dg.r=dogB.ang+PI/2;moving=sp;dogB.t-=dt;if(dogB.t<=0){dogB.mode='rest';dogB.lie=true;dogB.t=3}}
  const standing=!((dogB.mode==='rest'||dogB.mode==='sulk')&&dogB.lie);DOG.stand.visible=standing;DOG.lie.visible=!standing;
  dogB.phase+=dt*(moving?moving*7+3:0);
  for(const l of DOG.legs)l.rotation.x=moving?Math.sin(dogB.phase+l.userData.o)*Math.min(0.75,0.35+moving*0.18):(dogB.mode==='held'?0.3*Math.sin(t*9+l.userData.o):0);
  DOG.head.rotation.x=dogB.mode==='sulk'?0.5:dogB.mode==='eat'?0.75+Math.sin(t*10)*0.06:Math.sin(t*0.3)*0.08;DOG.head.rotation.y=dogB.mode==='eat'?0:Math.sin(t*0.45)*0.35;
  DOG.tail.rotation.y=Math.sin(t*(moving?14:8))*0.6;
  const base=onCot(dg);dg.base=base;dg.g.position.set(dg.x,base+(moving?Math.abs(Math.sin(dogB.phase))*0.03:0)+(dg.hop>0?Math.sin(dg.hop*PI)*0.18:0)+(drag&&drag.it===dg?0.05:0),dg.z);dg.g.rotation.y=dg.r;
  if(bubT>0){bubT-=dt;bv.set(dg.x,base+1.05,dg.z).project(cam);bub.style.left=(bv.x*0.5+0.5)*HW()+'px';bub.style.top=(-bv.y*0.5+0.5)*HH()+'px';if(bubT<=0)bub.hidden=true}}

function hideHint(){}

/* ================= portfolio hero: Jack at the desk, live North PB time and weather ================= */
const pick=a=>a[Math.random()*a.length|0];
const HW=()=>HERO.clientWidth||1,HH=()=>HERO.clientHeight||1;
// screens: TV cycles the work, monitor shows a design file
function screenTex(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=aniso;return{c,g:c.getContext('2d'),t}}
const TVS=[
 ['WORKBENCH','Mission Bay Daily','#1f5d7a'],['CASE STUDY','Aeroflow Health','#3c5a46'],['WORKBENCH','Blown: a San Diego surf atlas','#2b4f8c'],
 ['CASE STUDY','Workiva','#4a3f6b'],['WORKBENCH','North PB Weather','#8a5a2b'],['CASE STUDY','Go Bag','#7a2f2a'],
 ['WORKBENCH','La Jolla Cove Chat','#245e5a'],['CASE STUDY','Grundéns','#2f4f5f'],['WORKBENCH','Bay Records 2027','#3d4a2a'],
 ['CASE STUDY','Exploding Kittens','#6b3a2a'],['WORKBENCH','R2, my AI home base','#33373d'],['CASE STUDY','Ancient Nutrition','#5a4a2e']];
const tv=screenTex(512,300),mon=screenTex(384,220);let tvI=0;
const FONT='Archivo, system-ui, sans-serif',MONO='"IBM Plex Mono", ui-monospace, Menlo, monospace';
function wrapText(g,s,x,y,maxW,lh){const w=s.split(' ');let line='';for(const word of w){const t=line?line+' '+word:word;if(g.measureText(t).width>maxW&&line){g.fillText(line,x,y);line=word;y+=lh}else line=t}g.fillText(line,x,y)}
function drawTV(){const[k,title,col]=TVS[tvI%TVS.length],g=tv.g;g.fillStyle=col;g.fillRect(0,0,512,300);
  g.fillStyle='rgba(255,255,255,.08)';for(let i=0;i<6;i++){g.beginPath();g.arc(430,250,60+i*34,0,PI*2);g.lineWidth=2;g.strokeStyle='rgba(255,255,255,.07)';g.stroke()}
  g.fillStyle='rgba(255,255,255,.75)';g.font=`500 20px ${MONO}`;g.fillText(k,34,56);
  g.fillStyle='#fff';g.font=`700 50px ${FONT}`;wrapText(g,title,34,124,440,56);
  g.fillStyle='rgba(255,255,255,.6)';g.font=`500 16px ${MONO}`;g.fillText('jackrometty.com',34,272);tv.t.needsUpdate=true}
function drawMon(){const g=mon.g;g.fillStyle='#2a2c30';g.fillRect(0,0,384,220);g.fillStyle='#1d1f22';g.fillRect(0,0,52,220);g.fillRect(0,0,384,16);
  g.fillStyle='#eceae4';g.fillRect(70,30,140,160);g.fillRect(226,30,140,96);
  g.fillStyle='#c94b3c';g.fillRect(82,44,60,8);g.fillStyle='#b9b4aa';for(let i=0;i<5;i++)g.fillRect(82,62+i*12,100-i*9,5);
  g.fillStyle='#3a6ea5';g.fillRect(82,140,116,36);g.fillStyle='#d9d4c8';g.fillRect(238,42,116,48);g.fillStyle='#b9b4aa';g.fillRect(238,98,80,6);
  g.fillStyle='#4c8dff';g.fillRect(224,28,144,100);g.clearRect(226,30,140,96);g.fillStyle='#eceae4';g.fillRect(226,30,140,96);g.fillStyle='#d9d4c8';g.fillRect(238,42,116,48);
  g.fillStyle='#55585e';for(let i=0;i<7;i++)g.fillRect(10,26+i*24,32,12);mon.t.needsUpdate=true}
{const tm=new THREE.MeshBasicMaterial({map:tv.t,toneMapped:false}),c=byId.console.g;const top=0.18+1.111;
 const p=new THREE.Mesh(new THREE.PlaneGeometry(1.17,0.665),tm);p.position.set(0,top+0.07+0.36,-0.01);c.add(p);
 const mm=new THREE.MeshBasicMaterial({map:mon.t,toneMapped:false}),d=byId.desk.g;const q=new THREE.Mesh(new THREE.PlaneGeometry(0.56,0.32),mm);q.position.set(0,0.74+0.12+0.18,-0.18+0.017);d.add(q);
 window.__scr=[tm,mm]}
drawTV();drawMon();(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>{drawTV();drawMon()});

// Jack, at the desk. Built facing +z, seated in the egg chair
const JM={shirt:mat({color:'#3d5a73',roughness:.9}),pants:mat({color:'#3b3a38',roughness:.9}),skin:mat({color:'#e0b48f',roughness:.7}),hair:mat({color:'#4a3423',roughness:.9}),shoe:mat({color:'#ecebe6',roughness:.6})};
function limb(a,b,r,m){const d=new V3().subVectors(b,a),L=d.length();const o=new THREE.Mesh(new THREE.CapsuleGeometry(r,Math.max(0.01,L-2*r*0.2),4,10),m);o.position.copy(a).addScaledVector(d,0.5);o.quaternion.setFromUnitVectors(new V3(0,1,0),d.normalize());return o}
const jack=(()=>{const g=new THREE.Group(),sy=0.5;
  for(const s of[-1,1]){g.add(limb(new V3(s*0.1,sy,-0.02),new V3(s*0.11,sy+0.02,0.36),0.075,JM.pants));g.add(limb(new V3(s*0.11,sy+0.02,0.38),new V3(s*0.12,0.09,0.42),0.06,JM.pants));g.add(box(0.11,0.07,0.25,JM.shoe,s*0.12,0,0.47,0.03))}
  const torso=new THREE.Group();torso.position.set(0,sy+0.04,-0.04);g.add(torso);torso.rotation.x=0.14;
  torso.add(box(0.38,0.5,0.22,JM.shirt,0,0,0,0.08));torso.add(cyl(0.045,0.05,0.08,JM.skin,0,0.5,0));
  const head=new THREE.Group();head.position.set(0,0.66,0.01);torso.add(head);head.add(sph(0.11,JM.skin,0,0,0,0.92,1.05,1));
  head.add(sph(0.115,JM.hair,0,0.035,-0.02,0.97,0.8,1.02));head.add(sph(0.03,JM.skin,0.1,-0.01,0,0.5,1,0.8));head.add(sph(0.03,JM.skin,-0.1,-0.01,0,0.5,1,0.8));
  const arms=[];for(const s of[-1,1]){const a=new THREE.Group();a.position.set(s*0.21,0.44,0);torso.add(a);
    a.add(limb(new V3(0,0,0),new V3(s*0.02,-0.25,0.14),0.05,JM.shirt));a.add(limb(new V3(s*0.02,-0.25,0.14),new V3(-s*0.06,-0.22,0.42),0.04,JM.skin));a.add(sph(0.042,JM.skin,-s*0.07,-0.22,0.44));arms.push(a)}
  shade(g);return{g,torso,head,arms}})();
S.add(jack.g);
function seatJack(){const c=byId.chair;
  c.g.traverse(o=>{if(o.isMesh&&o.geometry.type==='SphereGeometry'&&o.geometry.parameters.radius===0.3)o.visible=false});
  if(!c.g.userData.seat){c.g.userData.seat=1;c.g.add(shade(box(0.48,0.07,0.46,M.white,0,0.42,0.02,0.03)));const bk=shade(box(0.46,0.5,0.06,M.white,0,0.46,-0.22,0.03));bk.rotation.x=-0.12;c.g.add(bk)}jack.g.position.set(c.x,0,c.z);jack.g.rotation.y=c.r+PI;jack.base=c.r+PI}
let petT=0;
function jackTick(dt,t){const k=still.matches?0:1;
  if(petT>0){petT-=dt;const e=Math.min(1,Math.min(petT,3.6-petT)*3);
    jack.g.rotation.y=jack.base-0.9*e;byId.chair.g.rotation.y=byId.chair.r-0.9*e;
    jack.torso.rotation.x=0.14+0.25*e;jack.torso.rotation.z=-0.18*e;jack.head.rotation.x=0.35*e;
    jack.arms[0].rotation.set(0.35*e+Math.sin(t*7)*0.12*e,0,0.55*e);jack.arms[1].rotation.set(0,0,0);return}
  jack.g.rotation.y=jack.base;byId.chair.g.rotation.y=byId.chair.r;jack.torso.rotation.set(0.14,0,0);
  jack.head.rotation.x=0.05+Math.sin(t*0.4)*0.04*k;jack.head.rotation.y=Math.sin(t*0.23)*0.12*k;
  jack.arms[0].rotation.set(Math.sin(t*13)*0.035*k,0,0);jack.arms[1].rotation.set(Math.sin(t*11+1)*0.035*k,0,0)}

// Apollo's extra plans: say hi to Dad, nap on the couch, watch TV, look at the beach
const petSpot=()=>({x:byId.chair.x+0.7,z:byId.chair.z+0.12});
function visitDad(){const p=petSpot();goTo(p.x,p.z,'pet',true,'chair')}
const _pick=pickPlan;
pickPlan=function(){const r=Math.random(),s=byId.sofa;
  if(r<0.14){visitDad();return}
  if(r<0.26&&s.on){goTo(s.x,s.z,'flop',false,'sofa');return}
  _pick()};
const _arrive=arrive;
arrive=function(){const g=dogB.goal,dg=byId.apollo;
  if(g==='pet'){dg.r=Math.atan2(byId.chair.x-dg.x,byId.chair.z-dg.z);dogB.mode='rest';dogB.lie=false;dogB.t=3.6;petT=3.6;say(pick(['Hi Dad!','Dad!','Pets please.','I missed you.']),2.4);confetti(dg.x,dg.z,0);hearts(dg.x,dg.z);return}
  if(g==='tv'){const c=byId.console;dg.r=Math.atan2(c.x-dg.x,c.z-dg.z);dogB.mode='rest';dogB.lie=false;dogB.t=5;say(pick(['Is this the one with the dogs?','Good show.','Squirrel on TV?']),2.6);return}
  if(g==='look'){dg.r=PI;dogB.mode='rest';dogB.lie=false;dogB.t=5;say(dogB.line||'Beach.',2.6);return}
  if(g==='spot'){dogB.mode='rest';dogB.lie=Math.random()<0.4;dogB.t=4;if(dogB.line)say(dogB.line,2.4);return}
  _arrive()};
function hearts(x,z){for(let i=0;i<6;i++){const m=new THREE.Mesh(heartG,heartM);m.position.set(x+(Math.random()-.5)*0.3,0.8+Math.random()*0.2,z+(Math.random()-.5)*0.3);m.scale.setScalar(0.05);FX.add(m);parts.push({m,vx:(Math.random()-.5)*0.2,vy:0.5+Math.random()*0.3,vz:(Math.random()-.5)*0.2,life:1.8,heart:true})}}
const heartShape=new THREE.Shape();heartShape.moveTo(0,-0.6);heartShape.bezierCurveTo(-1.3,0.3,-0.6,1.3,0,0.55);heartShape.bezierCurveTo(0.6,1.3,1.3,0.3,0,-0.6);
const heartG=new THREE.ShapeGeometry(heartShape),heartM=new THREE.MeshBasicMaterial({color:'#e2524a',side:THREE.DoubleSide});
const _fx=fxTick;fxTick=function(dt){_fx(dt);for(const p of parts)if(p.heart){p.m.quaternion.copy(cam.quaternion);p.m.scale.setScalar(0.06+0.015*Math.sin(p.life*8));p.vy=0.45}};

// taps: Apollo goes wherever you point
const LINES={bowls:['Snack time.','Bowl check.'],cot:['Nap time.','My bed.'],sofa:['Couch nap.','The good spot.'],snuffle:['Sniff sniff.'],murphy:['Dad’s bed. Forbidden.'],plant:['Leaf.'],lamp:['Light.'],
  runner:['Anything dropped?','Kitchen patrol.'],bartable:['Balcony!'],stool:['Balcony!'],tall:['Books.'],shoe:['Shoes. Walk?'],console:['TV time.']};
function tap(e){setNdc(e);ray.setFromCamera(ndc,cam);const dg=byId.apollo;
  const hj=ray.intersectObject(jack.g,true)[0],hd=ray.intersectObject(dg.g,true)[0];
  const hi=ray.intersectObjects(items.filter(i=>i.on&&i.id!=='apollo').map(i=>i.g),true)[0];
  const ho=ray.intersectObjects([out],true)[0];const hf=ray.intersectObject(floor,false)[0];
  const best=[hd&&['dog',hd],hj&&['jack',hj],hi&&['item',hi]].filter(Boolean).sort((a,b)=>a[1].distance-b[1].distance)[0];
  if(best&&best[0]==='dog'){dg.hop=1;SFX.woof();say(pick(['Boop.','Hi!','Treat?','Woof.']));return}
  if(best&&(best[0]==='jack'||(best[0]==='item'&&['chair','desk'].includes(itemOf(best[1].object)?.id)))){visitDad();return}
  if(best){const it=itemOf(best[1].object);if(!it)return;dogB.line=pick(LINES[it.id]||['Sniff.']);
    if(it.id==='cot'){goTo(it.x,it.z,'cot',true);say(dogB.line);return}
    if(it.id==='sofa'){goTo(it.x,it.z,'flop',true,'sofa');say(dogB.line);return}
    if(it.id==='bowls'){goTo(it.x+Math.sin(it.r)*0.5,it.z+Math.cos(it.r)*0.5,'bowls',true);say(dogB.line);return}
    if(it.id==='console'){goTo(it.x+Math.sin(it.r)*1.3,it.z+Math.cos(it.r)*1.3,'tv',true);return}
    const fx=it.x+Math.sin(it.r)*(it.d/2+0.35),fz=it.z+Math.cos(it.r)*(it.d/2+0.35);goTo(fx,fz,'sniff',true,it.id);say(dogB.line);return}
  if(hf){const p=hf.point,Rg=regionAt(p.x,p.z);const x=Math.min(Math.max(p.x,Rg.x0+0.3),Rg.x1-0.3),z=Math.min(Math.max(p.z,Rg.z0+0.3),Rg.z1-0.3);dogB.line=null;goTo(x,z,'spot',true);return}
  if(ho||true){const p=(ho&&ho.point)||new V3(0,0,-20);dogB.line=p.x>3.2&&p.z>-6?'Café smells!':p.z<-11?pick(['Ocean!','Seagull!','I see a lab. HI LAB.']):pick(['Beach?','Walk?','The beach is RIGHT there.']);goTo(0.2,BAL.z0+0.45,'look',true)}}

// live North PB time and weather
const WX={t:null,code:null,cloud:0,vis:20000,rise:6.8,set:16.8,ok:false};
function laNow(){const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/Los_Angeles',hour:'numeric',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const h=+p.find(x=>x.type==='hour').value,m=+p.find(x=>x.type==='minute').value;return{h,m,f:h+m/60}}
function dayT(f){const r=WX.rise,s=WX.set,noon=(r+s)/2;
  if(f<r-0.6||f>s+0.9)return 1;if(f<r)return 1-(f-(r-0.6))/0.6*1;if(f<noon)return 0.32*(f-r)/(noon-r);if(f<s-1)return 0.32+0.3*(f-noon)/(s-1-noon);if(f<s)return 0.62+0.18*(f-(s-1));return 0.8+0.2*(f-s)/0.9}
const WORD=c=>c==null?'':c===0?'clear':c<=2?'partly cloudy':c===3?'overcast':c<=48?'foggy':c<=57?'drizzly':c<=67?'rainy':c<=77?'snowy?!':c<=82?'showers':'stormy';
let rain=null;
function setRain(on,heavy){if(on&&!rain){const n=heavy?1400:700,pos=new Float32Array(n*6);for(let i=0;i<n;i++){const x=(Math.random()-.5)*26,y=Math.random()*14-3.4,z=(Math.random()-.5)*26-4;pos.set([x,y,z,x+0.02,y-0.35,z],i*6)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));rain=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#c9d6e2',transparent:true,opacity:0.55}));S.add(rain)}
  if(!on&&rain){S.remove(rain);rain=null}}
function rainTick(dt){if(!rain)return;const a=rain.geometry.attributes.position,p=a.array;for(let i=0;i<p.length;i+=6){let y=p[i+1]-dt*9;if(y<-3.4)y+=14;p[i+1]=y;p[i+4]=y-0.35;if(Math.hypot(p[i],p[i+2]+0.6)<4.4&&y<2.7&&p[i+2]>Z0-1.4&&p[i+2]<ZE){p[i+1]=y=10}}a.needsUpdate=true}
function applyLive(){const n=laNow(),t=dayT(n.f);setTime(t);
  const night=t>0.85;for(const m of window.__scr)m.color.setScalar(night?1:0.92);
  const c=WX.code,fog=c===45||c===48||WX.vis<3000,wet=c!=null&&((c>=51&&c<=67)||(c>=80&&c<=82)||c>=95),gray=WX.cloud>70||fog||wet;
  if(gray){sun.intensity*=fog?0.25:0.35;const g=new THREE.Color('#aeb6bd');sky.material.uniforms.top.value.lerp(g,0.65);sky.material.uniforms.bot.value.lerp(g,0.6)}
  S.fog=fog?new THREE.Fog(sky.material.uniforms.bot.value.clone(),9,34):null;setRain(wet,c>=63);
  const hh=n.h%12||12,ap=n.h<12?'AM':'PM';
  $('studio-live').textContent=`Live from North Pacific Beach · ${hh}:${String(n.m).padStart(2,'0')} ${ap}${WX.t!=null?` · ${Math.round(WX.t)}°F${WX.code!=null?`, ${WORD(WX.code)}`:''}`:''}`}
async function getWeather(){try{const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=32.80&longitude=-117.25&current=temperature_2m,weather_code,cloud_cover,visibility&daily=sunrise,sunset&temperature_unit=fahrenheit&timezone=America%2FLos_Angeles&forecast_days=1');
  const d=await r.json();WX.t=d.current.temperature_2m;WX.code=d.current.weather_code;WX.cloud=d.current.cloud_cover;WX.vis=d.current.visibility??20000;
  const hm=s=>{const m=String(s).match(/T(\d+):(\d+)/);return m?+m[1]+m[2]/60:null};WX.rise=hm(d.daily.sunrise[0])??6.8;WX.set=hm(d.daily.sunset[0])??16.8;WX.ok=true}catch(_){}applyLive()}

/* ---------- loop, only while the hero is on screen ---------- */
function resize(){const w=HW(),h=HH();R.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{resize();setView()},120)});
const tmp=new V3(),clock=new THREE.Clock(),still=matchMedia('(prefers-reduced-motion: reduce)');
let RUN=true,LOOP=false;
function kick(){if(RUN&&!LOOP&&!document.hidden){LOOP=true;clock.getDelta();requestAnimationFrame(frame)}}
new IntersectionObserver(es=>{RUN=es[0].isIntersecting;kick()},{rootMargin:'80px'}).observe(HERO);
document.addEventListener('visibilitychange',kick);
let tvClock=0,first=true;
function frame(){if(!RUN||document.hidden){LOOP=false;return}requestAnimationFrame(frame);const dt=Math.min(clock.getDelta(),0.05),t=clock.elapsedTime;
  camTick(dt);
  for(const w of walls){const outside=w.n.dot(tmp.copy(cam.position).sub(w.c))>0;const s=outside?0.1:0.24;w.g.scale.y+=(s-w.g.scale.y)*(first?1:Math.min(1,dt*9))}
  uppers.visible=false;cans.visible=false;fxTick(dt);rainTick(dt);
  tvClock+=dt;if(tvClock>4.5){tvClock=0;tvI++;drawTV()}
  if(window.__foam)window.__foam.forEach((f,i)=>{f.position.z=-12.3-i*1.8+Math.sin(t*0.7+i*1.3)*0.5;f.material.opacity=0.55+0.25*Math.sin(t*0.7+i)});
  const dg=byId.apollo;if(dg.hop>0)dg.hop=Math.max(0,dg.hop-dt*2.2);
  jackTick(dt,t);
  if(!still.matches){tail.rotation.y=Math.sin(t*7)*0.55;head.rotation.y=Math.sin(t*0.45)*0.45;dogTick(dt,t)}
  R.render(S,cam);if(first){first=false;HERO.classList.add('live')}}

/* ---------- boot ---------- */
function tidyBack(){S.updateMatrixWorld(true);const wallMeshes=new Set();for(const w of walls)w.g.traverse(o=>wallMeshes.add(o));const bb=new THREE.Box3(),c=new V3(),sz=new V3();
  arch.traverse(o=>{if(!o.isMesh||o===floor||wallMeshes.has(o))return;bb.setFromObject(o);bb.getCenter(c);bb.getSize(sz);if(c.z>Z1-0.08&&bb.max.y>0.95)o.visible=false})}
function start(){tidyBack();if(matchMedia('(pointer:coarse)').matches)for(const p of HERO.querySelectorAll('.studio-note p'))p.textContent=p.textContent.replace('Click anywhere','Tap anywhere');byId.apollo.on=true;real();byId.runner.on=true;seatJack();
  const a=byId.apollo;a.x=byId.cot.x;a.z=byId.cot.z;a.r=-10*DEG;dogB.mode='rest';dogB.lie=true;dogB.t=3;
  resize();setView();applyLive();getWeather();setInterval(applyLive,60000);setInterval(getWeather,15*60000);kick()}
start()
}
