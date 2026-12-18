import {
  IslandObject$valueOf30obked8qhk27 as IslandObject$valueOf,
  IslandObject$PACK$getInstancex2lnm9vj8709 as IslandObject$PACK$getInstance,
  IslandBoard1akl2rul8f69v as IslandBoard,
  IslandCell3brpn4rlbgyyf as IslandCell,
  IslandGhost3lm62mo9xwawv as IslandGhost,
  IslandAction$MOVE$getInstanceq81qx9umzvtk as IslandAction$MOVE$getInstance,
  IslandAction$TURN$getInstancenbrm7mrst3jc as IslandAction$TURN$getInstance,
  IslandAction$STORE$getInstance1wc6idxoyvchl as IslandAction$STORE$getInstance,
  IslandGround$MEADOW$getInstance3t1i787qof3gx as IslandGround$MEADOW$getInstance,
  IslandGround$SNOW$getInstance2u2b1vgbglkzb as IslandGround$SNOW$getInstance,
  IslandDress1yorocfpi6bg2 as IslandDress,
  PackColour104p49tv3kr8u as PackColour,
  PackDrawingpahm3hpwrykh as PackDrawing,
  PackArtk9bmhl4s60nx as PackArt,
  PovSpothwioqb3npidp as PovSpot,
  PovRecipesnaedtkb6x2ea as PovRecipes,
  PovRecipe$Companion$getInstance607o9x9ktjhc as PovRecipe$Companion$getInstance,
  PovMoonStyle$VIOLET$getInstance9z1sddzjs283 as PovMoonStyle$VIOLET$getInstance,
  PovMoonStyle$SILVER$getInstance19whk2t6tfr0p as PovMoonStyle$SILVER$getInstance,
  PovMoonStyle$AMBER$getInstancejl2dxvbh4qud as PovMoonStyle$AMBER$getInstance,
  PovMoon3o5hp8082i1o7 as PovMoon,
  PovRecipee1uguf0yg7nk as PovRecipe,
  IslandPackArt$getInstance1xc4ez8srfue7 as IslandPackArt$getInstance,
  packPixelsToArgb2bu7w3gr0wxmi as packPixelsToArgb,
  ActorCue$ALWAYS$getInstance2v0o8cnzoa6xk as ActorCue$ALWAYS$getInstance,
  ActorCue$DAY$getInstancehq7ou8uys2v6 as ActorCue$DAY$getInstance,
  ActorCue$NIGHT$getInstance1klxnrxhzgrv as ActorCue$NIGHT$getInstance,
  ActorCue$RAIN$getInstance3akownsg335cs as ActorCue$RAIN$getInstance,
  ActorCue$MUSIC$getInstanceh0qhfzn9svuo as ActorCue$MUSIC$getInstance,
  ActorCue$CHARGING$getInstance197w0cfxqslmk as ActorCue$CHARGING$getInstance,
  ActorCue$LOW_BATTERY$getInstance1i3q4738soaev as ActorCue$LOW_BATTERY$getInstance,
  SceneActor2mbigvilfp7p0 as SceneActor,
  SceneLamp1ufni21lri96y as SceneLamp,
  SceneRecipe3861tbt2clhly as SceneRecipe,
  SceneWeather$CLEAR$getInstance229w08ve3sza6 as SceneWeather$CLEAR$getInstance,
  SceneWeather$CLOUDY$getInstancee8uz9o9xp37s as SceneWeather$CLOUDY$getInstance,
  SceneWeather$RAIN$getInstance10cgab5t1ghqn as SceneWeather$RAIN$getInstance,
  SceneWeather$SNOW$getInstance2xd96dgivg313 as SceneWeather$SNOW$getInstance,
  DayRoutine$SLEEP$getInstance1kkgzy8p3nu3f as DayRoutine$SLEEP$getInstance,
  DayRoutine$COFFEE$getInstanceiasmsnu0p8zq as DayRoutine$COFFEE$getInstance,
  DayRoutine$WORK$getInstance2d5xkrn4dx36z as DayRoutine$WORK$getInstance,
  DayRoutine$WANDER$getInstance2azalzdspt0cw as DayRoutine$WANDER$getInstance,
  DayRoutine$WINE$getInstance2x1unjtwh73dx as DayRoutine$WINE$getInstance,
  SceneMoment303mutmrd0gt0 as SceneMoment,
} from './luma-launcher-engine-core.mjs';
import {
  IslandItem$FromPack1olujlc2lt80c as IslandItem$FromPack,
  IslandSpot$WHOLE$getInstance3qwijqcmx90x0 as IslandSpot$WHOLE$getInstance,
  IslandSpot$Companion$getInstance31czdko2giq4l as IslandSpot$Companion$getInstance,
  IslandPosition3jngfbw3dqytk as IslandPosition,
  IslandFootprint$HALF$getInstance2ptsx6vzms8cq as IslandFootprint$HALF$getInstance,
  IslandTool$Place2lshp73p79hys as IslandTool$Place,
  IslandItemKind$CROP$getInstance2kt9jd6ihdk8 as IslandItemKind$CROP$getInstance,
  IslandTilegtmxheusz9ym as IslandTile,
  IslandTool$Hand$instanceh75g5poictpy as IslandTool$Hand$instance,
  IslandItemKind$BUILDING$getInstance1x2moik9aonxp as IslandItemKind$BUILDING$getInstance,
  IslandTool$Move$instanceybzknbyc3xzu as IslandTool$Move$instance,
  IslandState2sw85b6iansji as IslandState,
  IslandItem$Companion$getInstancea906mpmr50g5 as IslandItem$Companion$getInstance,
  IslandPackItems$getInstance3kv3vh3rhkk04 as IslandPackItems$getInstance,
  IslandItemKind$DECORATION$getInstanceil0vp27wmxvw as IslandItemKind$DECORATION$getInstance,
  IslandItemKind$ANIMAL$getInstance2cwcdy62344fy as IslandItemKind$ANIMAL$getInstance,
  IslandItemKind$TREE$getInstance3u9ka7taouhsh as IslandItemKind$TREE$getInstance,
  IslandLook$SNOW$getInstance34iidgfzb04b1 as IslandLook$SNOW$getInstance,
  PackLookBase$SNOW$getInstance1q9izd5b90qqf as PackLookBase$SNOW$getInstance,
  inLanguageya5c5a32re5b as inLanguage,
  PovHours$NIGHT$getInstance1u4dg3sah2bqd as PovHours$NIGHT$getInstance,
  PovHours$DAY$getInstance32o84xkjum9b3 as PovHours$DAY$getInstance,
  DayLife$instance3iz7y5cxifrfq as DayLife$instance,
} from './luma-launcher-core-domain.mjs';
import {
  removePrefix279df90bhrqqg as removePrefix,
  emptyList1g2z5xcrvp2zy as emptyList,
  plus20p0vtfmu0596 as plus,
  Unit$instance3kz1zqli6gr1r as Unit$instance,
  sortedWith2csnbbb21k0lg as sortedWith,
  Long2qws0ah9gnpki as Long,
  protoOf180f3jzyo7rfj as protoOf,
  equals2au1ep9vhcato as equals,
  FunctionAdapter3lcrrz3moet5b as FunctionAdapter,
  isInterface3d6p8outrmvmk as isInterface,
  Comparator2b3maoeh98xtg as Comparator,
  hashCodeq5arwsb9dgti as hashCode,
  initMetadataForClassbxx6q50dy2s7 as initMetadataForClass,
  VOID3gxj6tk5isa35 as VOID,
  compareValues1n2ayl87ihzfk as compareValues,
  initMetadataForInterface1egvbzx539z91 as initMetadataForInterface,
  toString30pk9tzaqopn as toString,
  getBooleanHashCode1bbj3u6b3v0a7 as getBooleanHashCode,
  THROW_CCE2g6jy02ryeudk as THROW_CCE,
  KtMap140uvy3s5zad8 as KtMap,
  until1jbpn0z3f8lbg as until,
  collectionSizeOrDefault36dulx8yinfqm as collectionSizeOrDefault,
  ArrayList$ArrayList_init_$Create$a978fvbbts3d as ArrayList$ArrayList_init_$Create$,
  first58ocm7j58k3q as first,
  throwNoWhenBranchMatchedExceptionenz4uulbgji as throwNoWhenBranchMatchedException,
  listOfNotNull2woi2boe01ub4 as listOfNotNull,
  constructCallableReference23y65rf941mch as constructCallableReference,
  ensureNotNull1e947j3ixpazm as ensureNotNull,
  staticInitializationFailureWithClassName361v7ih158jx0 as staticInitializationFailureWithClassName,
  staticInitializationFailure3bt9sgdbkogwk as staticInitializationFailure,
  Enum3alwj03lh1n41 as Enum,
  setOf45ia9pnfhe90 as setOf,
  plus310ted5e4i90h as plus_0,
  compareBy2697bq0ffft96 as compareBy,
  initMetadataForObject1cxne3s9w65el as initMetadataForObject,
  toString1pkumu07cwy4m as toString_0,
  getStringHashCode26igk1bx568vk as getStringHashCode,
  ArrayList$ArrayList_init_$Create$2xrifdqz5xirg as ArrayList$ArrayList_init_$Create$_0,
  addAll1k27qatfgp3k5 as addAll,
  initMetadataForCompanion1wyw17z38v6ac as initMetadataForCompanion,
  startsWith26w8qjqapeeq6 as startsWith,
  CoroutineImpl2sn3kjnwmfr10 as CoroutineImpl,
  get_COROUTINE_SUSPENDED3ujt3p13qm4iy as get_COROUTINE_SUSPENDED,
  initMetadataForCoroutine1i7lbatuf5bnt as initMetadataForCoroutine,
  Char$__init__impl__fq95zlrzocepzq3zgi as Char$__init__impl__fq95zl,
  substringBeforeLastqh7oeuvefdek as substringBeforeLast,
  coerceIn10f36k81le1mm as coerceIn,
  toSet2orjxp16sotqu as toSet,
  emptySetcxexqki71qfa as emptySet,
} from './kotlin-kotlin-stdlib.mjs';
//region block: imports
var imul = Math.imul;
//endregion
//region block: pre-declaration
initMetadataForClass(sam$kotlin_Comparator$0, 'sam$kotlin_Comparator$0', VOID, VOID, [Comparator, FunctionAdapter]);
function tap$default(position, pickOnly, flipped, $super) {
  pickOnly = pickOnly === VOID ? false : pickOnly;
  flipped = flipped === VOID ? false : flipped;
  var tmp;
  if ($super === VOID) {
    this.f24(position, pickOnly, flipped);
    tmp = Unit$instance;
  } else {
    tmp = $super.f24.call(this, position, pickOnly, flipped);
  }
  return tmp;
}
function move$default(from, to, turned, $super) {
  turned = turned === VOID ? false : turned;
  var tmp;
  if ($super === VOID) {
    this.h24(from, to, turned);
    tmp = Unit$instance;
  } else {
    tmp = $super.h24.call(this, from, to, turned);
  }
  return tmp;
}
function showPlacing(placing) {
}
function showCarrying(carrying) {
}
initMetadataForInterface(IslandPlay$Host, 'Host');
initMetadataForClass(IslandPlay$Placement, 'Placement');
initMetadataForClass(IslandPlay$sam$kotlin_Comparator$0, 'sam$kotlin_Comparator$0', VOID, VOID, [Comparator, FunctionAdapter]);
initMetadataForClass(IslandPlay, 'IslandPlay');
initMetadataForClass(IslandShop$Shelf, 'Shelf', VOID, Enum);
initMetadataForObject(IslandShop, 'IslandShop');
initMetadataForClass(LookChoice$Own, 'Own');
initMetadataForClass(LookChoice$FromPack, 'FromPack');
initMetadataForCompanion(LookChoice$Companion);
initMetadataForCoroutine($recipesCOROUTINE$, CoroutineImpl);
initMetadataForCoroutine($recipeCOROUTINE$, CoroutineImpl);
initMetadataForCoroutine($sceneRecipeCOROUTINE$, CoroutineImpl);
initMetadataForObject(SceneFraming, 'SceneFraming');
//endregion
function toObject(_this__u8e3s4) {
  var tmp;
  if (_this__u8e3s4 instanceof IslandItem$FromPack) {
    tmp = IslandObject$PACK$getInstance();
  } else {
    tmp = IslandObject$valueOf(_this__u8e3s4.x1u_1);
  }
  return tmp;
}
function get_packKey(_this__u8e3s4) {
  var tmp;
  if (_this__u8e3s4 instanceof IslandItem$FromPack) {
    tmp = removePrefix(_this__u8e3s4.x1u_1, 'pack:');
  } else {
    tmp = null;
  }
  return tmp;
}
function toBoard(_this__u8e3s4) {
  // Inline function 'kotlin.arrayOfNulls' call
  var size = imul(_this__u8e3s4.d1u_1, _this__u8e3s4.d1u_1);
  var cells = Array(size);
  // Inline function 'kotlin.arrayOfNulls' call
  var size_0 = imul(_this__u8e3s4.d1u_1, _this__u8e3s4.d1u_1);
  var smalls = Array(size_0);
  // Inline function 'kotlin.collections.iterator' call
  var _iterator__ex2g4s = _this__u8e3s4.h1u_1.x1().i();
  $l$loop: while (_iterator__ex2g4s.j()) {
    var _destruct__k2r9zo = _iterator__ex2g4s.k();
    // Inline function 'kotlin.collections.component1' call
    var position = _destruct__k2r9zo.q1();
    // Inline function 'kotlin.collections.component2' call
    var tile = _destruct__k2r9zo.r1();
    if (position.o1u_1 >= _this__u8e3s4.d1u_1 || position.p1u_1 >= _this__u8e3s4.d1u_1 || !tile.p1w_1.c1y())
      continue $l$loop;
    var at = imul(position.p1u_1, _this__u8e3s4.d1u_1) + position.o1u_1 | 0;
    var cell = toCell(tile, position.q1u_1);
    if (position.q1u_1.equals(IslandSpot$WHOLE$getInstance())) {
      cells[at] = cell;
    } else {
      // Inline function 'kotlin.collections.orEmpty' call
      var tmp0_elvis_lhs = smalls[at];
      var tmp$ret$5 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
      smalls[at] = plus(tmp$ret$5, cell);
    }
  }
  var inductionVariable = 0;
  var last = smalls.length - 1 | 0;
  if (inductionVariable <= last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var tmp0_safe_receiver = smalls[i];
      var tmp;
      if (tmp0_safe_receiver == null) {
        tmp = null;
      } else {
        // Inline function 'kotlin.collections.sortedBy' call
        // Inline function 'kotlin.comparisons.compareBy' call
        var tmp_0 = toBoard$lambda;
        var tmp$ret$7 = new sam$kotlin_Comparator$0(tmp_0);
        tmp = sortedWith(tmp0_safe_receiver, tmp$ret$7);
      }
      smalls[i] = tmp;
    }
     while (inductionVariable <= last);
  return new IslandBoard(_this__u8e3s4.d1u_1, _this__u8e3s4.e1u_1, cells, _this__u8e3s4.a1x(), _this__u8e3s4.z1x(), _this__u8e3s4.v1x(), smalls, _this__u8e3s4.f1y());
}
function toCell(_this__u8e3s4, spot) {
  var tmp = toObject(_this__u8e3s4.p1w_1);
  var tmp_0 = _this__u8e3s4.p1w_1.x1x() ? _this__u8e3s4.e20() : new Long(0, 0);
  var tmp_1 = _this__u8e3s4.r1w_1 > 0;
  var tmp0_elvis_lhs = _this__u8e3s4.f20();
  return new IslandCell(tmp, _this__u8e3s4.q1w_1, tmp_0, tmp_1, tmp0_elvis_lhs == null ? new Long(0, 0) : tmp0_elvis_lhs, !(_this__u8e3s4.s1w_1 === spot.u1y()), spot.j20(), spot.i20(), get_packKey(_this__u8e3s4.p1w_1));
}
function islandPosition(col, row, quarter) {
  return new IslandPosition(col, row, IslandSpot$Companion$getInstance().h20(quarter % 2 | 0, quarter / 2 | 0));
}
function sam$kotlin_Comparator$0(function_0) {
  this.e24_1 = function_0;
}
protoOf(sam$kotlin_Comparator$0).w9 = function (a, b) {
  return this.e24_1(a, b);
};
protoOf(sam$kotlin_Comparator$0).compare = function (a, b) {
  return this.w9(a, b);
};
protoOf(sam$kotlin_Comparator$0).i2 = function () {
  return this.e24_1;
};
protoOf(sam$kotlin_Comparator$0).equals = function (other) {
  var tmp;
  if (!(other == null) && isInterface(other, Comparator)) {
    var tmp_0;
    if (!(other == null) && isInterface(other, FunctionAdapter)) {
      tmp_0 = equals(this.i2(), other.i2());
    } else {
      tmp_0 = false;
    }
    tmp = tmp_0;
  } else {
    tmp = false;
  }
  return tmp;
};
protoOf(sam$kotlin_Comparator$0).hashCode = function () {
  return hashCode(this.i2());
};
function toBoard$lambda(a, b) {
  // Inline function 'kotlin.comparisons.compareValuesBy' call
  var tmp = a.d13_1 + a.e13_1 | 0;
  var tmp$ret$2 = b.d13_1 + b.e13_1 | 0;
  return compareValues(tmp, tmp$ret$2);
}
function IslandPlay$Host() {
}
function IslandPlay$Placement(tile, at, from, turned) {
  from = from === VOID ? null : from;
  turned = turned === VOID ? false : turned;
  this.s24_1 = tile;
  this.t24_1 = at;
  this.u24_1 = from;
  this.v24_1 = turned;
}
protoOf(IslandPlay$Placement).w24 = function () {
  return this.v24_1 && !this.t24_1.q1u_1.k1w().equals(IslandFootprint$HALF$getInstance());
};
protoOf(IslandPlay$Placement).x24 = function () {
  return this.w24() ? this.s24_1.t1w(VOID, VOID, VOID, !this.s24_1.s1w_1) : this.s24_1;
};
protoOf(IslandPlay$Placement).y24 = function (tile, at, from, turned) {
  return new IslandPlay$Placement(tile, at, from, turned);
};
protoOf(IslandPlay$Placement).z24 = function (tile, at, from, turned, $super) {
  tile = tile === VOID ? this.s24_1 : tile;
  at = at === VOID ? this.t24_1 : at;
  from = from === VOID ? this.u24_1 : from;
  turned = turned === VOID ? this.v24_1 : turned;
  return $super === VOID ? this.y24(tile, at, from, turned) : $super.y24.call(this, tile, at, from, turned);
};
protoOf(IslandPlay$Placement).toString = function () {
  return 'Placement(' + 'tile=' + this.s24_1.toString() + ', ' + 'at=' + this.t24_1.toString() + ', ' + 'from=' + toString(this.u24_1) + ', ' + 'turned=' + this.v24_1 + ')';
};
protoOf(IslandPlay$Placement).hashCode = function () {
  var result = this.s24_1.hashCode();
  result = imul(result, 31) + this.t24_1.hashCode() | 0;
  result = imul(result, 31) + (this.u24_1 == null ? 0 : this.u24_1.hashCode()) | 0;
  result = imul(result, 31) + getBooleanHashCode(this.v24_1) | 0;
  return result;
};
protoOf(IslandPlay$Placement).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof IslandPlay$Placement))
    return false;
  if (!this.s24_1.equals(other.s24_1))
    return false;
  if (!this.t24_1.equals(other.t24_1))
    return false;
  if (!equals(this.u24_1, other.u24_1))
    return false;
  if (!(this.v24_1 === other.v24_1))
    return false;
  return true;
};
function IslandPlay$wanted($this) {
  var tmp = $this.d25_1.g1u_1;
  var tmp0_safe_receiver = tmp instanceof IslandTool$Place ? tmp : null;
  var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.w1u_1;
  var tmp_0;
  if (tmp1_safe_receiver == null) {
    tmp_0 = null;
  } else {
    // Inline function 'kotlin.takeIf' call
    var tmp_1;
    if ($this.c25_1 && !tmp1_safe_receiver.y1u().equals(IslandItemKind$CROP$getInstance())) {
      tmp_1 = tmp1_safe_receiver;
    } else {
      tmp_1 = null;
    }
    tmp_0 = tmp_1;
  }
  return tmp_0;
}
function IslandPlay$showPlacement($this) {
  var current = $this.g25_1;
  var wanted = IslandPlay$wanted($this);
  var tmp;
  if (!((current == null ? null : current.u24_1) == null)) {
    // Inline function 'kotlin.takeIf' call
    var tmp_0;
    var tmp_1;
    if ($this.c25_1) {
      var tmp0 = $this.d25_1.h1u_1;
      // Inline function 'kotlin.collections.get' call
      var key = current.u24_1;
      var tmp$ret$2 = (isInterface(tmp0, KtMap) ? tmp0 : THROW_CCE()).u1(key);
      tmp_1 = equals(tmp$ret$2, current.s24_1);
    } else {
      tmp_1 = false;
    }
    if (tmp_1) {
      tmp_0 = current;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  } else {
    if (wanted == null) {
      tmp = null;
    } else {
      var tmp2_safe_receiver = current == null ? null : current.s24_1;
      if (equals(tmp2_safe_receiver == null ? null : tmp2_safe_receiver.p1w_1, wanted)) {
        tmp = current;
      } else {
        tmp = new IslandPlay$Placement(new IslandTile(wanted, new Long(0, 0)), IslandPlay$firstRoomFor($this, wanted));
      }
    }
  }
  $this.g25_1 = tmp;
  IslandPlay$showGhost($this);
}
function IslandPlay$showGhost($this) {
  var placement = $this.g25_1;
  var tmp;
  if (placement == null) {
    tmp = null;
  } else {
    // Inline function 'kotlin.let' call
    tmp = new IslandGhost(toCell(placement.x24(), placement.t24_1.q1u_1), placement.t24_1.o1u_1, placement.t24_1.p1u_1, !$this.d25_1.w1y(placement.t24_1, placement.s24_1.p1w_1, placement.u24_1), placement.s24_1.p1w_1.o1w());
  }
  $this.a25_1.a18(tmp);
  $this.b25_1.p24(!(placement == null));
}
function IslandPlay$firstRoomFor($this, item) {
  var middle = ($this.d25_1.d1u_1 - 1 | 0) / 2.0;
  var spot = IslandSpot$Companion$getInstance().n1w(item.k1w(), IslandSpot$WHOLE$getInstance());
  // Inline function 'kotlin.collections.map' call
  var this_0 = until(0, imul($this.d25_1.d1u_1, $this.d25_1.d1u_1));
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_0, 10));
  var inductionVariable = this_0.y_1;
  var last = this_0.z_1;
  if (inductionVariable <= last)
    do {
      var item_0 = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var it = item_0;
      var tmp$ret$2 = new IslandPosition(it % $this.d25_1.d1u_1 | 0, it / $this.d25_1.d1u_1 | 0, spot);
      destination.h(tmp$ret$2);
    }
     while (!(item_0 === last));
  // Inline function 'kotlin.collections.sortedBy' call
  // Inline function 'kotlin.comparisons.compareBy' call
  var tmp = IslandPlay$IslandPlay$firstRoomFor$lambda(middle);
  var tmp$ret$4 = new IslandPlay$sam$kotlin_Comparator$0(tmp);
  // Inline function 'kotlin.let' call
  var all = sortedWith(destination, tmp$ret$4);
  var tmp$ret$7;
  $l$block: {
    // Inline function 'kotlin.collections.firstOrNull' call
    var _iterator__ex2g4s = all.i();
    while (_iterator__ex2g4s.j()) {
      var element = _iterator__ex2g4s.k();
      if ($this.d25_1.x1y(element, item)) {
        tmp$ret$7 = element;
        break $l$block;
      }
    }
    tmp$ret$7 = null;
  }
  var tmp0_elvis_lhs = tmp$ret$7;
  return tmp0_elvis_lhs == null ? first(all) : tmp0_elvis_lhs;
}
function IslandPlay$onGhostPointed($this, col, row, quarter) {
  var tmp0_elvis_lhs = $this.g25_1;
  var tmp;
  if (tmp0_elvis_lhs == null) {
    return Unit$instance;
  } else {
    tmp = tmp0_elvis_lhs;
  }
  var placement = tmp;
  var pointed = islandPosition(col, row, quarter);
  var spot = IslandSpot$Companion$getInstance().v1y(placement.s24_1.p1w_1.k1w(), pointed.q1u_1, placement.t24_1.q1u_1.u1y());
  $this.g25_1 = placement.z24(VOID, pointed.r1u(VOID, VOID, spot));
  IslandPlay$showGhost($this);
}
function IslandPlay$onAction($this, action) {
  var placement = $this.g25_1;
  var target = $this.f25_1;
  switch (action.z1_1) {
    case 3:
      if (placement != null)
        if (!(placement.u24_1 == null)) {
          $this.b25_1.h24(placement.u24_1, placement.t24_1, placement.v24_1);
          $this.g25_1 = null;
          IslandPlay$showGhost($this);
        } else {
          $this.b25_1.g24(placement.t24_1, VOID, placement.w24());
        }

      break;
    case 4:
      $this.g25_1 = null;
      IslandPlay$showGhost($this);
      if ((placement == null ? null : placement.u24_1) == null) {
        $this.b25_1.l24(IslandTool$Hand$instance);
      }

      break;
    case 1:
      if (!(placement == null)) {
        if (placement.s24_1.p1w_1.o1w()) {
          var tmp3_turned = !placement.v24_1;
          var tmp4_at = placement.t24_1.r1u(VOID, VOID, placement.t24_1.q1u_1.r1y());
          $this.g25_1 = placement.z24(VOID, tmp4_at, VOID, tmp3_turned);
          IslandPlay$showGhost($this);
        }
      } else {
        if (target == null)
          null;
        else {
          // Inline function 'kotlin.let' call
          $this.b25_1.j24(target);
        }
      }

      break;
    case 2:
      if (target == null)
        null;
      else {
        // Inline function 'kotlin.let' call
        IslandPlay$unpick($this);
        $this.b25_1.k24(target);
      }

      break;
    case 0:
      if (target == null)
        null;
      else {
        // Inline function 'kotlin.let' call
        var tmp0_elvis_lhs = $this.d25_1.h1u_1.u1(target);
        var tmp;
        if (tmp0_elvis_lhs == null) {
          return Unit$instance;
        } else {
          tmp = tmp0_elvis_lhs;
        }
        var tile = tmp;
        IslandPlay$unpick($this);
        $this.g25_1 = new IslandPlay$Placement(tile, target, target);
        IslandPlay$showGhost($this);
      }

      break;
    default:
      throwNoWhenBranchMatchedException(action);
      break;
  }
}
function IslandPlay$pick($this, position) {
  var tmp0_safe_receiver = $this.d25_1.h1u_1.u1(position);
  var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.p1w_1;
  var tmp;
  if (tmp1_elvis_lhs == null) {
    return IslandPlay$unpick($this);
  } else {
    tmp = tmp1_elvis_lhs;
  }
  var item = tmp;
  $this.f25_1 = position;
  var tmp_0 = IslandAction$MOVE$getInstance();
  // Inline function 'kotlin.takeIf' call
  var this_0 = IslandAction$TURN$getInstance();
  var tmp_1;
  if (item.o1w()) {
    tmp_1 = this_0;
  } else {
    tmp_1 = null;
  }
  var tmp_2 = tmp_1;
  // Inline function 'kotlin.takeIf' call
  var this_1 = IslandAction$STORE$getInstance();
  var tmp_3;
  if (!item.y1u().equals(IslandItemKind$BUILDING$getInstance())) {
    tmp_3 = this_1;
  } else {
    tmp_3 = null;
  }
  var tmp$ret$2 = tmp_3;
  $this.a25_1.h18(position.o1u_1, position.p1u_1, listOfNotNull([tmp_0, tmp_2, tmp$ret$2]));
}
function IslandPlay$unpick($this) {
  if ($this.f25_1 == null)
    return Unit$instance;
  $this.f25_1 = null;
  if ($this.e25_1 == null) {
    $this.a25_1.j18();
  }
}
function IslandPlay$onTile($this, col, row, quarter) {
  var position = islandPosition(col, row, quarter);
  if (!$this.c25_1) {
    $this.b25_1.g24(position, true);
    return Unit$instance;
  }
  $this.b25_1.n24();
  var tmp0_subject = $this.d25_1.g1u_1;
  if (equals(tmp0_subject, IslandTool$Move$instance)) {
    IslandPlay$carry($this, position);
  } else if (equals(tmp0_subject, IslandTool$Hand$instance)) {
    IslandPlay$pickOrGather($this, position);
  } else {
    $this.b25_1.g24(position);
  }
}
function IslandPlay$pickOrGather($this, position) {
  var at = $this.d25_1.n1y(position);
  var tmp;
  if (at == null) {
    tmp = null;
  } else {
    // Inline function 'kotlin.let' call
    tmp = $this.d25_1.h1u_1.u1(at);
  }
  var tile = tmp;
  var now = $this.b25_1.r24();
  if (at == null || tile == null || equals(at, $this.f25_1)) {
    IslandPlay$unpick($this);
  } else if (tile.o1y(now) || tile.p1y(now)) {
    IslandPlay$unpick($this);
    $this.b25_1.g24(position);
  } else {
    IslandPlay$pick($this, at);
  }
}
function IslandPlay$carry($this, position) {
  var at = $this.d25_1.n1y(position);
  var from = $this.e25_1;
  if (!(at == null) && equals(at, from)) {
    IslandPlay$setDown($this);
  } else if (!(at == null)) {
    $this.e25_1 = at;
    $this.a25_1.i18(at.o1u_1, at.p1u_1);
    $this.b25_1.q24(true);
  } else if (!(from == null)) {
    $this.b25_1.i24(from, position);
    IslandPlay$setDown($this);
  }
}
function IslandPlay$onHouse($this, col, row) {
  if (!$this.c25_1) {
    $this.b25_1.m24();
  } else if (equals($this.d25_1.g1u_1, IslandTool$Move$instance) || equals($this.d25_1.g1u_1, IslandTool$Hand$instance)) {
    IslandPlay$onTile($this, col, row, 0);
  } else {
    $this.b25_1.o24();
  }
}
function IslandPlay$setDown($this) {
  $this.e25_1 = null;
  $this.a25_1.j18();
  $this.b25_1.q24(false);
}
function IslandPlay$sam$kotlin_Comparator$0(function_0) {
  this.h25_1 = function_0;
}
protoOf(IslandPlay$sam$kotlin_Comparator$0).w9 = function (a, b) {
  return this.h25_1(a, b);
};
protoOf(IslandPlay$sam$kotlin_Comparator$0).compare = function (a, b) {
  return this.w9(a, b);
};
protoOf(IslandPlay$sam$kotlin_Comparator$0).i2 = function () {
  return this.h25_1;
};
protoOf(IslandPlay$sam$kotlin_Comparator$0).equals = function (other) {
  var tmp;
  if (!(other == null) && isInterface(other, Comparator)) {
    var tmp_0;
    if (!(other == null) && isInterface(other, FunctionAdapter)) {
      tmp_0 = equals(this.i2(), other.i2());
    } else {
      tmp_0 = false;
    }
    tmp = tmp_0;
  } else {
    tmp = false;
  }
  return tmp;
};
protoOf(IslandPlay$sam$kotlin_Comparator$0).hashCode = function () {
  return hashCode(this.i2());
};
function IslandPlay$IslandPlay$onTile$ref(p0) {
  return constructCallableReference(function (p0_0, p1, p2) {
    var tmp0 = p0;
    IslandPlay$onTile(tmp0, p0_0, p1, p2);
    return Unit$instance;
  }, 3, 0, 14, 'onTile', [p0]);
}
function IslandPlay$IslandPlay$onHouse$ref(p0) {
  return constructCallableReference(function (p0_0, p1) {
    var tmp0 = p0;
    IslandPlay$onHouse(tmp0, p0_0, p1);
    return Unit$instance;
  }, 2, 0, 15, 'onHouse', [p0]);
}
function IslandPlay$IslandPlay$onGhostPointed$ref(p0) {
  return constructCallableReference(function (p0_0, p1, p2) {
    var tmp0 = p0;
    IslandPlay$onGhostPointed(tmp0, p0_0, p1, p2);
    return Unit$instance;
  }, 3, 0, 16, 'onGhostPointed', [p0]);
}
function IslandPlay$IslandPlay$onAction$ref(p0) {
  return constructCallableReference(function (p0_0) {
    var tmp0 = p0;
    IslandPlay$onAction(tmp0, p0_0);
    return Unit$instance;
  }, 1, 0, 17, 'onAction', [p0]);
}
function IslandPlay$IslandPlay$firstRoomFor$lambda($middle) {
  return function (a, b) {
    // Inline function 'kotlin.comparisons.compareValuesBy' call
    // Inline function 'kotlin.math.abs' call
    var x = a.o1u_1 - $middle;
    var tmp = Math.abs(x);
    // Inline function 'kotlin.math.abs' call
    var x_0 = a.p1u_1 - $middle;
    var tmp_0 = tmp + Math.abs(x_0);
    // Inline function 'kotlin.math.abs' call
    var x_1 = b.o1u_1 - $middle;
    var tmp_1 = Math.abs(x_1);
    // Inline function 'kotlin.math.abs' call
    var x_2 = b.p1u_1 - $middle;
    var tmp$ret$4 = tmp_1 + Math.abs(x_2);
    return compareValues(tmp_0, tmp$ret$4);
  };
}
function IslandPlay(scene, host) {
  this.a25_1 = scene;
  this.b25_1 = host;
  this.c25_1 = false;
  this.d25_1 = new IslandState();
  this.e25_1 = null;
  this.f25_1 = null;
  this.g25_1 = null;
  this.a25_1.b10_1 = IslandPlay$IslandPlay$onTile$ref(this);
  this.a25_1.f10_1 = IslandPlay$IslandPlay$onHouse$ref(this);
  this.a25_1.c10_1 = IslandPlay$IslandPlay$onGhostPointed$ref(this);
  this.a25_1.d10_1 = IslandPlay$IslandPlay$onAction$ref(this);
}
protoOf(IslandPlay).i25 = function (state) {
  this.d25_1 = state;
  this.a25_1.f18(toBoard(state));
  var tmp;
  if (!equals(state.g1u_1, IslandTool$Move$instance)) {
    tmp = true;
  } else {
    var tmp0_safe_receiver = this.e25_1;
    var tmp_0;
    if (tmp0_safe_receiver == null) {
      tmp_0 = null;
    } else {
      // Inline function 'kotlin.let' call
      // Inline function 'kotlin.collections.contains' call
      // Inline function 'kotlin.collections.containsKey' call
      var this_0 = state.h1u_1;
      tmp_0 = !(isInterface(this_0, KtMap) ? this_0 : THROW_CCE()).s1(tmp0_safe_receiver);
    }
    tmp = tmp_0 === true;
  }
  if (tmp) {
    IslandPlay$setDown(this);
  }
  var tmp1_safe_receiver = this.f25_1;
  var tmp_1;
  if (tmp1_safe_receiver == null) {
    tmp_1 = null;
  } else {
    // Inline function 'kotlin.let' call
    tmp_1 = state.n1y(tmp1_safe_receiver);
  }
  this.f25_1 = tmp_1;
  if (this.f25_1 == null || !equals(state.g1u_1, IslandTool$Hand$instance)) {
    IslandPlay$unpick(this);
  } else {
    IslandPlay$pick(this, ensureNotNull(this.f25_1));
  }
  IslandPlay$showPlacement(this);
};
protoOf(IslandPlay).j25 = function () {
  this.a25_1.f18(toBoard(this.d25_1));
};
protoOf(IslandPlay).m24 = function () {
  if (this.c25_1)
    return Unit$instance;
  this.c25_1 = true;
  IslandPlay$showPlacement(this);
};
protoOf(IslandPlay).k25 = function () {
  if (!this.c25_1)
    return Unit$instance;
  this.c25_1 = false;
  IslandPlay$setDown(this);
  IslandPlay$unpick(this);
  IslandPlay$showPlacement(this);
};
var IslandShop$Shelf$static_init_state;
function IslandShop$Shelf$static_init() {
  var state = IslandShop$Shelf$static_init_state;
  if (!state)
    return Unit$instance;
  if (state === 2) {
    staticInitializationFailureWithClassName(IslandShop$Shelf);
  }
  IslandShop$Shelf$static_init_state = 0;
  try {
    IslandShop$Shelf$SEEDS$instance = new IslandShop$Shelf('SEEDS', 0);
    IslandShop$Shelf$TREES$instance = new IslandShop$Shelf('TREES', 1);
    IslandShop$Shelf$ANIMALS$instance = new IslandShop$Shelf('ANIMALS', 2);
    IslandShop$Shelf$DECOR$instance = new IslandShop$Shelf('DECOR', 3);
  } catch ($p) {
    var reason = $p;
    IslandShop$Shelf$static_init_state = 2;
    staticInitializationFailure(reason);
  }
}
var IslandShop$Shelf$SEEDS$instance;
var IslandShop$Shelf$TREES$instance;
var IslandShop$Shelf$ANIMALS$instance;
var IslandShop$Shelf$DECOR$instance;
function IslandShop$Shelf$SEEDS$getInstance() {
  IslandShop$Shelf$static_init();
  return IslandShop$Shelf$SEEDS$instance;
}
function IslandShop$Shelf$TREES$getInstance() {
  IslandShop$Shelf$static_init();
  return IslandShop$Shelf$TREES$instance;
}
function IslandShop$Shelf$ANIMALS$getInstance() {
  IslandShop$Shelf$static_init();
  return IslandShop$Shelf$ANIMALS$instance;
}
function IslandShop$Shelf$DECOR$getInstance() {
  IslandShop$Shelf$static_init();
  return IslandShop$Shelf$DECOR$instance;
}
var IslandShop$instance;
function IslandShop$getInstance() {
  if (IslandShop$instance == null)
    new IslandShop();
  return IslandShop$instance;
}
function IslandShop$Shelf(name, ordinal) {
  Enum.call(this, name, ordinal);
}
function IslandShop$IslandShop$_get_goods_$lambda_n25ykw(it) {
  return it.a1x();
}
function IslandShop$IslandShop$_get_goods_$lambda_n25ykw_0(it) {
  return it.v1w();
}
function IslandShop() {
  IslandShop$instance = this;
  this.l25_1 = setOf([IslandItem$Companion$getInstance().q1v_1, IslandItem$Companion$getInstance().y1v_1]);
}
protoOf(IslandShop).m25 = function () {
  var tmp = plus_0(IslandItem$Companion$getInstance().x1(), IslandPackItems$getInstance().l20());
  var tmp_0 = IslandShop$IslandShop$_get_goods_$lambda_n25ykw;
  return sortedWith(tmp, compareBy([tmp_0, IslandShop$IslandShop$_get_goods_$lambda_n25ykw_0]));
};
protoOf(IslandShop).n25 = function (item) {
  return item.y1u().equals(IslandItemKind$CROP$getInstance()) ? IslandShop$Shelf$SEEDS$getInstance() : item.y1u().equals(IslandItemKind$TREE$getInstance()) || this.l25_1.s(item) ? IslandShop$Shelf$TREES$getInstance() : item.y1u().equals(IslandItemKind$ANIMAL$getInstance()) ? IslandShop$Shelf$ANIMALS$getInstance() : item.y1u().equals(IslandItemKind$DECORATION$getInstance()) ? IslandShop$Shelf$DECOR$getInstance() : null;
};
var LookChoice$Companion$instance;
function LookChoice$Own(look) {
  this.o25_1 = look;
}
protoOf(LookChoice$Own).q1 = function () {
  // Inline function 'kotlin.text.lowercase' call
  // Inline function 'kotlin.js.asDynamic' call
  return this.o25_1.y1_1.toLowerCase();
};
protoOf(LookChoice$Own).p25 = function () {
  return new IslandDress(this.q1(), this.o25_1.equals(IslandLook$SNOW$getInstance()) ? IslandGround$SNOW$getInstance() : IslandGround$MEADOW$getInstance());
};
protoOf(LookChoice$Own).toString = function () {
  return 'Own(' + 'look=' + this.o25_1.toString() + ')';
};
protoOf(LookChoice$Own).hashCode = function () {
  return this.o25_1.hashCode();
};
protoOf(LookChoice$Own).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof LookChoice$Own))
    return false;
  if (!this.o25_1.equals(other.o25_1))
    return false;
  return true;
};
function LookChoice$FromPack(key, packageName, name, packName, base, colours, wallpaper) {
  this.q25_1 = key;
  this.r25_1 = packageName;
  this.s25_1 = name;
  this.t25_1 = packName;
  this.u25_1 = base;
  this.v25_1 = colours;
  this.w25_1 = wallpaper;
}
protoOf(LookChoice$FromPack).p25 = function () {
  return new IslandDress(this.q25_1, this.u25_1.equals(PackLookBase$SNOW$getInstance()) ? IslandGround$SNOW$getInstance() : IslandGround$MEADOW$getInstance(), this.v25_1);
};
protoOf(LookChoice$FromPack).toString = function () {
  return 'FromPack(' + 'key=' + this.q25_1 + ', ' + 'packageName=' + this.r25_1 + ', ' + 'name=' + this.s25_1 + ', ' + 'packName=' + this.t25_1 + ', ' + 'base=' + this.u25_1.toString() + ', ' + 'colours=' + toString_0(this.v25_1) + ', ' + 'wallpaper=' + this.w25_1 + ')';
};
protoOf(LookChoice$FromPack).hashCode = function () {
  var result = getStringHashCode(this.q25_1);
  result = imul(result, 31) + getStringHashCode(this.r25_1) | 0;
  result = imul(result, 31) + getStringHashCode(this.s25_1) | 0;
  result = imul(result, 31) + getStringHashCode(this.t25_1) | 0;
  result = imul(result, 31) + this.u25_1.hashCode() | 0;
  result = imul(result, 31) + hashCode(this.v25_1) | 0;
  result = imul(result, 31) + (this.w25_1 == null ? 0 : getStringHashCode(this.w25_1)) | 0;
  return result;
};
protoOf(LookChoice$FromPack).equals = function (other) {
  if (this === other)
    return true;
  if (!(other instanceof LookChoice$FromPack))
    return false;
  if (!(this.q25_1 === other.q25_1))
    return false;
  if (!(this.r25_1 === other.r25_1))
    return false;
  if (!(this.s25_1 === other.s25_1))
    return false;
  if (!(this.t25_1 === other.t25_1))
    return false;
  if (!this.u25_1.equals(other.u25_1))
    return false;
  if (!equals(this.v25_1, other.v25_1))
    return false;
  if (!(this.w25_1 == other.w25_1))
    return false;
  return true;
};
function LookChoice$Companion() {
}
protoOf(LookChoice$Companion).x25 = function (packs, language) {
  // Inline function 'kotlin.collections.flatMap' call
  var tmp0 = packs.o1q_1;
  // Inline function 'kotlin.collections.flatMapTo' call
  var destination = ArrayList$ArrayList_init_$Create$_0();
  var _iterator__ex2g4s = tmp0.i();
  while (_iterator__ex2g4s.j()) {
    var element = _iterator__ex2g4s.k();
    var tmp$ret$2;
    $l$block: {
      var tmp0_elvis_lhs = element.j1q_1;
      var tmp;
      if (tmp0_elvis_lhs == null) {
        tmp$ret$2 = emptyList();
        break $l$block;
      } else {
        tmp = tmp0_elvis_lhs;
      }
      var pack = tmp;
      // Inline function 'kotlin.collections.map' call
      var this_0 = pack.d1q_1;
      // Inline function 'kotlin.collections.mapTo' call
      var destination_0 = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_0, 10));
      var _iterator__ex2g4s_0 = this_0.i();
      while (_iterator__ex2g4s_0.j()) {
        var item = _iterator__ex2g4s_0.k();
        var tmp$ret$5 = new LookChoice$FromPack(element.m1q(item.u1r_1), element.i1q_1, inLanguage(item.v1r_1, language), pack.w1p_1, item.w1r_1, item.x1r_1, item.y1r_1);
        destination_0.h(tmp$ret$5);
      }
      tmp$ret$2 = destination_0;
    }
    var list = tmp$ret$2;
    addAll(destination, list);
  }
  return destination;
};
function get_BUILT_IN_LOOKS() {
  _init_properties_PackArtMapper_kt__czomex();
  return BUILT_IN_LOOKS;
}
var BUILT_IN_LOOKS;
function toPackArt(_this__u8e3s4) {
  _init_properties_PackArtMapper_kt__czomex();
  var tmp0_elvis_lhs = _this__u8e3s4.j1q_1;
  var tmp;
  if (tmp0_elvis_lhs == null) {
    return null;
  } else {
    tmp = tmp0_elvis_lhs;
  }
  var pack = tmp;
  // Inline function 'kotlin.collections.map' call
  var this_0 = pack.b1q_1;
  // Inline function 'kotlin.collections.mapTo' call
  var destination = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.i();
  while (_iterator__ex2g4s.j()) {
    var item = _iterator__ex2g4s.k();
    var tmp$ret$2 = new PackColour(item.z1r_1, item.a1s_1);
    destination.h(tmp$ret$2);
  }
  // Inline function 'kotlin.collections.map' call
  var this_1 = pack.c1q_1;
  // Inline function 'kotlin.collections.mapTo' call
  var destination_0 = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_1, 10));
  var _iterator__ex2g4s_0 = this_1.i();
  while (_iterator__ex2g4s_0.j()) {
    var item_0 = _iterator__ex2g4s_0.k();
    var tmp_0 = qualified(_this__u8e3s4, item_0.f1s_1);
    var tmp0_safe_receiver = item_0.g1s_1;
    var tmp_1;
    if (tmp0_safe_receiver == null) {
      tmp_1 = null;
    } else {
      // Inline function 'kotlin.let' call
      tmp_1 = sceneLookName(_this__u8e3s4.i1q_1, tmp0_safe_receiver);
    }
    var tmp$ret$5 = new PackDrawing(tmp_0, tmp_1, item_0.h1s_1, item_0.i1s_1, item_0.j1s_1);
    destination_0.h(tmp$ret$5);
  }
  return new PackArt(pack.v1p_1, destination, destination_0);
}
function qualified(_this__u8e3s4, slot) {
  _init_properties_PackArtMapper_kt__czomex();
  return startsWith(slot, 'item:') ? 'item:' + _this__u8e3s4.i1q_1 + '/' + removePrefix(slot, 'item:') : slot;
}
function sceneLookName(packageName, look) {
  _init_properties_PackArtMapper_kt__czomex();
  return get_BUILT_IN_LOOKS().s(look) ? look : packageName + '/' + look;
}
var properties_initialized_PackArtMapper_kt_kswdqd;
function _init_properties_PackArtMapper_kt__czomex() {
  var state = properties_initialized_PackArtMapper_kt_kswdqd;
  if (!state)
    return Unit$instance;
  if (state === 2)
    staticInitializationFailureWithClassName();
  properties_initialized_PackArtMapper_kt_kswdqd = 0;
  try {
    BUILT_IN_LOOKS = setOf(['meadow', 'snow']);
  } catch ($p) {
    var reason = $p;
    properties_initialized_PackArtMapper_kt_kswdqd = 2;
    staticInitializationFailure(reason);
  }
}
function recipes(_this__u8e3s4, hours, picture, $completion) {
  return (new $recipesCOROUTINE$(_this__u8e3s4, hours, picture, $completion)).k7();
}
function recipe(_this__u8e3s4, hour, picture, $completion) {
  return (new $recipeCOROUTINE$(_this__u8e3s4, hour, picture, $completion)).k7();
}
function toPov(_this__u8e3s4) {
  return new PovSpot(_this__u8e3s4.z1s_1, _this__u8e3s4.a1t_1);
}
function $recipesCOROUTINE$(_this__u8e3s4, hours, picture, resultContinuation) {
  CoroutineImpl.call(this, resultContinuation);
  this.g26_1 = _this__u8e3s4;
  this.h26_1 = hours;
  this.i26_1 = picture;
}
protoOf($recipesCOROUTINE$).k7 = function () {
  var suspendResult = this.e7_1;
  $sm: do
    try {
      var tmp = this.c7_1;
      switch (tmp) {
        case 0:
          this.d7_1 = 4;
          this.m26_1 = this.g26_1.y23_1.i1r(!this.h26_1.equals(PovHours$NIGHT$getInstance()));
          this.l26_1 = this.g26_1.y23_1.i1r(this.h26_1.equals(PovHours$DAY$getInstance()));
          this.c7_1 = 1;
          suspendResult = recipe(this.g26_1, this.m26_1, this.i26_1, this);
          if (suspendResult === get_COROUTINE_SUSPENDED()) {
            return suspendResult;
          }

          continue $sm;
        case 1:
          var tmp0_elvis_lhs = suspendResult;
          var tmp_0;
          if (tmp0_elvis_lhs == null) {
            return null;
          } else {
            tmp_0 = tmp0_elvis_lhs;
          }

          this.j26_1 = tmp_0;
          if (this.l26_1.equals(this.m26_1)) {
            this.k26_1 = this.j26_1;
            this.c7_1 = 3;
            continue $sm;
          } else {
            this.c7_1 = 2;
            suspendResult = recipe(this.g26_1, this.l26_1, this.i26_1, this);
            if (suspendResult === get_COROUTINE_SUSPENDED()) {
              return suspendResult;
            }
            continue $sm;
          }

        case 2:
          var tmp1_elvis_lhs = suspendResult;
          var tmp_1;
          if (tmp1_elvis_lhs == null) {
            return null;
          } else {
            tmp_1 = tmp1_elvis_lhs;
          }

          this.k26_1 = tmp_1;
          this.c7_1 = 3;
          continue $sm;
        case 3:
          var ARGUMENT = this.k26_1;
          return new PovRecipes(this.j26_1, ARGUMENT);
        case 4:
          throw this.f7_1;
      }
    } catch ($p) {
      var e = $p;
      if (this.d7_1 === 4) {
        throw e;
      } else {
        this.c7_1 = this.d7_1;
        this.f7_1 = e;
      }
    }
   while (true);
};
function $recipeCOROUTINE$(_this__u8e3s4, hour, picture, resultContinuation) {
  CoroutineImpl.call(this, resultContinuation);
  this.v26_1 = _this__u8e3s4;
  this.w26_1 = hour;
  this.x26_1 = picture;
}
protoOf($recipeCOROUTINE$).k7 = function () {
  var suspendResult = this.e7_1;
  $sm: do
    try {
      var tmp = this.c7_1;
      switch (tmp) {
        case 0:
          this.d7_1 = 3;
          this.z26_1 = substringBeforeLast(this.v26_1.x23_1, Char$__init__impl__fq95zl(47));
          this.c7_1 = 1;
          suspendResult = this.x26_1(this.z26_1, this.w26_1.j1r_1, this);
          if (suspendResult === get_COROUTINE_SUSPENDED()) {
            return suspendResult;
          }

          continue $sm;
        case 1:
          var tmp0_safe_receiver = suspendResult;
          var tmp_0;
          if (tmp0_safe_receiver == null) {
            tmp_0 = null;
          } else {
            var tmp_1;
            if (PovRecipe$Companion$getInstance().p1m(tmp0_safe_receiver)) {
              tmp_1 = tmp0_safe_receiver;
            } else {
              tmp_1 = null;
            }
            tmp_0 = tmp_1;
          }

          var tmp1_elvis_lhs = tmp_0;
          var tmp_2;
          if (tmp1_elvis_lhs == null) {
            return null;
          } else {
            tmp_2 = tmp1_elvis_lhs;
          }

          this.y26_1 = tmp_2;
          this.c7_1 = 2;
          suspendResult = this.x26_1(this.z26_1, this.w26_1.k1r_1, this);
          if (suspendResult === get_COROUTINE_SUSPENDED()) {
            return suspendResult;
          }

          continue $sm;
        case 2:
          var tmp2_safe_receiver = suspendResult;
          var tmp_3;
          if (tmp2_safe_receiver == null) {
            tmp_3 = null;
          } else {
            var tmp_4;
            if (PovRecipe$Companion$getInstance().p1m(tmp2_safe_receiver)) {
              tmp_4 = tmp2_safe_receiver;
            } else {
              tmp_4 = null;
            }
            tmp_3 = tmp_4;
          }

          var tmp3_elvis_lhs = tmp_3;
          var tmp_5;
          if (tmp3_elvis_lhs == null) {
            return null;
          } else {
            tmp_5 = tmp3_elvis_lhs;
          }

          var map = tmp_5;
          var tmp_6 = this.w26_1.equals(this.v26_1.y23_1.d1r_1) ? this.v26_1.x23_1 : this.v26_1.x23_1 + ', the other hour';
          var tmp4_safe_receiver = this.w26_1.m1r_1;
          var tmp_7;
          if (tmp4_safe_receiver == null) {
            tmp_7 = null;
          } else {
            var tmp_8 = toPov(tmp4_safe_receiver.x1s_1);
            var tmp_9 = toPov(tmp4_safe_receiver.y1s_1);
            var tmp0_subject = tmp4_safe_receiver.w1s_1;
            switch (tmp0_subject.z1_1) {
              case 0:
                var tmp_10 = PovMoonStyle$VIOLET$getInstance();
                break;
              case 1:
                tmp_10 = PovMoonStyle$SILVER$getInstance();
                break;
              case 2:
                tmp_10 = PovMoonStyle$AMBER$getInstance();
                break;
              default:
                throwNoWhenBranchMatchedException(tmp0_subject);
                break;
            }
            tmp_7 = new PovMoon(tmp_8, tmp_9, tmp_10);
          }

          var tmp_11 = tmp_7;
          var tmp5_safe_receiver = this.w26_1.n1r_1;
          return new PovRecipe(tmp_6, this.y26_1, map, tmp_11, this.w26_1.l1r_1, tmp5_safe_receiver == null ? null : toPov(tmp5_safe_receiver), this.w26_1.o1r_1.b1t_1, this.w26_1.o1r_1.c1t_1, this.w26_1.p1r_1);
        case 3:
          throw this.f7_1;
      }
    } catch ($p) {
      var e = $p;
      if (this.d7_1 === 3) {
        throw e;
      } else {
        this.c7_1 = this.d7_1;
        this.f7_1 = e;
      }
    }
   while (true);
};
function islandRedraws(_this__u8e3s4) {
  var tmp = IslandPackArt$getInstance();
  // Inline function 'kotlin.collections.mapNotNull' call
  // Inline function 'kotlin.collections.mapNotNullTo' call
  var destination = ArrayList$ArrayList_init_$Create$_0();
  // Inline function 'kotlin.collections.forEach' call
  var _iterator__ex2g4s = _this__u8e3s4.i();
  while (_iterator__ex2g4s.j()) {
    var element = _iterator__ex2g4s.k();
    var tmp0_safe_receiver = toPackArt(element);
    if (tmp0_safe_receiver == null)
      null;
    else {
      // Inline function 'kotlin.let' call
      destination.h(tmp0_safe_receiver);
    }
  }
  return tmp.ay(destination);
}
function sceneRecipe(_this__u8e3s4, key, picture, $completion) {
  return (new $sceneRecipeCOROUTINE$(_this__u8e3s4, key, picture, $completion)).k7();
}
function $sceneRecipeCOROUTINE$(_this__u8e3s4, key, picture, resultContinuation) {
  CoroutineImpl.call(this, resultContinuation);
  this.i27_1 = _this__u8e3s4;
  this.j27_1 = key;
  this.k27_1 = picture;
}
protoOf($sceneRecipeCOROUTINE$).k7 = function () {
  var suspendResult = this.e7_1;
  $sm: do
    try {
      var tmp = this.c7_1;
      switch (tmp) {
        case 0:
          this.d7_1 = 2;
          var tmp0_elvis_lhs = this.i27_1.f1r(this.j27_1);
          var tmp_0;
          if (tmp0_elvis_lhs == null) {
            return null;
          } else {
            tmp_0 = tmp0_elvis_lhs;
          }

          var _destruct__k2r9zo = tmp_0;
          var installed = _destruct__k2r9zo.ma();
          this.l27_1 = _destruct__k2r9zo.na();
          var tmp1_elvis_lhs = installed.j1q_1;
          var tmp_1;
          if (tmp1_elvis_lhs == null) {
            return null;
          } else {
            tmp_1 = tmp1_elvis_lhs;
          }

          this.m27_1 = tmp_1;
          this.c7_1 = 1;
          suspendResult = this.k27_1(installed.i1q_1, this.l27_1.s1q_1, this);
          if (suspendResult === get_COROUTINE_SUSPENDED()) {
            return suspendResult;
          }

          continue $sm;
        case 1:
          var tmp2_elvis_lhs = suspendResult;
          var tmp_2;
          if (tmp2_elvis_lhs == null) {
            return null;
          } else {
            tmp_2 = tmp2_elvis_lhs;
          }

          var backdrop = tmp_2;
          var tmp_3;
          var containsArg = backdrop.cg_1;
          if (!(160 <= containsArg ? containsArg <= 320 : false)) {
            tmp_3 = true;
          } else {
            var containsArg_0 = backdrop.dg_1;
            tmp_3 = !(100 <= containsArg_0 ? containsArg_0 <= 400 : false);
          }

          if (tmp_3)
            return null;
          var this_0 = this.m27_1.b1q_1;
          var destination = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_0, 10));
          var _iterator__ex2g4s = this_0.i();
          while (_iterator__ex2g4s.j()) {
            var item = _iterator__ex2g4s.k();
            destination.h(new PackColour(item.z1r_1, item.a1s_1));
          }

          var colours = destination;
          var tmp0 = this.l27_1.y1q_1;
          var destination_0 = ArrayList$ArrayList_init_$Create$_0();
          var _iterator__ex2g4s_0 = tmp0.i();
          while (_iterator__ex2g4s_0.j()) {
            var element = _iterator__ex2g4s_0.k();
            var tmp$ret$2 = Unit$instance;
            l$ret$3: do {
              var tmp0_0 = this.m27_1.c1q_1;
              var tmp$ret$0;
              l$ret$1: do {
                var _iterator__ex2g4s_1 = tmp0_0.i();
                while (_iterator__ex2g4s_1.j()) {
                  var element_0 = _iterator__ex2g4s_1.k();
                  if (element_0.f1s_1 === 'scene:' + this.l27_1.q1q_1 + ':' + element.b1s_1) {
                    tmp$ret$0 = element_0;
                    break l$ret$1;
                  }
                }
                tmp$ret$0 = null;
              }
               while (false);
              var tmp0_elvis_lhs_0 = tmp$ret$0;
              var tmp_4;
              if (tmp0_elvis_lhs_0 == null) {
                tmp$ret$2 = null;
                break l$ret$3;
              } else {
                tmp_4 = tmp0_elvis_lhs_0;
              }
              var sprite = tmp_4;
              var this_1 = sprite.j1s_1;
              var destination_1 = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_1, 10));
              var _iterator__ex2g4s_2 = this_1.i();
              while (_iterator__ex2g4s_2.j()) {
                var item_0 = _iterator__ex2g4s_2.k();
                destination_1.h(packPixelsToArgb(item_0, colours));
              }
              var tmp1_subject = element.e1s_1;
              switch (tmp1_subject.z1_1) {
                case 0:
                  var tmp_5 = ActorCue$ALWAYS$getInstance();
                  break;
                case 1:
                  tmp_5 = ActorCue$DAY$getInstance();
                  break;
                case 2:
                  tmp_5 = ActorCue$NIGHT$getInstance();
                  break;
                case 3:
                  tmp_5 = ActorCue$RAIN$getInstance();
                  break;
                case 4:
                  tmp_5 = ActorCue$MUSIC$getInstance();
                  break;
                case 5:
                  tmp_5 = ActorCue$CHARGING$getInstance();
                  break;
                case 6:
                  tmp_5 = ActorCue$LOW_BATTERY$getInstance();
                  break;
                default:
                  throwNoWhenBranchMatchedException(tmp1_subject);
                  break;
              }
              tmp$ret$2 = new SceneActor(sprite.h1s_1, sprite.i1s_1, destination_1, element.c1s_1, element.d1s_1, tmp_5);
            }
             while (false);
            var tmp0_safe_receiver = tmp$ret$2;
            if (tmp0_safe_receiver == null)
              null;
            else {
              destination_0.h(tmp0_safe_receiver);
            }
          }

          var actors = destination_0;
          var tmp3_elvis_lhs = this.l27_1.u1q_1;
          var artHeight = tmp3_elvis_lhs == null ? backdrop.dg_1 - this.l27_1.t1q_1 | 0 : tmp3_elvis_lhs;
          var tmp_6 = coerceIn(this.l27_1.t1q_1, 0, backdrop.dg_1 - 1 | 0);
          var tmp_7 = coerceIn(artHeight, 1, backdrop.dg_1 - coerceIn(this.l27_1.t1q_1, 0, backdrop.dg_1 - 1 | 0) | 0);
          var tmp_8 = toSet(this.l27_1.v1q_1);
          var tmp4_safe_receiver = this.l27_1.w1q_1;
          var tmp5_safe_receiver = tmp4_safe_receiver == null ? null : tmp4_safe_receiver.l1s_1;
          var tmp0_elvis_lhs_1 = tmp5_safe_receiver == null ? null : toSet(tmp5_safe_receiver);
          var tmp_9 = tmp0_elvis_lhs_1 == null ? emptySet() : tmp0_elvis_lhs_1;
          var tmp6_safe_receiver = this.l27_1.w1q_1;
          var tmp_10;
          if (tmp6_safe_receiver == null) {
            tmp_10 = null;
          } else {
            tmp_10 = new Int32Array([tmp6_safe_receiver.m1s_1, tmp6_safe_receiver.n1s_1, tmp6_safe_receiver.o1s_1, tmp6_safe_receiver.p1s_1]);
          }

          var tmp_11 = tmp_10;
          var this_2 = this.l27_1.x1q_1;
          var destination_2 = ArrayList$ArrayList_init_$Create$(collectionSizeOrDefault(this_2, 10));
          var _iterator__ex2g4s_3 = this_2.i();
          while (_iterator__ex2g4s_3.j()) {
            var item_1 = _iterator__ex2g4s_3.k();
            destination_2.h(new SceneLamp(item_1.q1s_1, item_1.r1s_1, item_1.s1s_1, item_1.t1s_1, item_1.u1s_1, item_1.v1s_1));
          }

          return new SceneRecipe(backdrop.cg_1, backdrop.dg_1, backdrop.eg_1, tmp_6, tmp_7, tmp_8, tmp_9, tmp_11, destination_2, actors, this.l27_1.z1q_1);
        case 2:
          throw this.f7_1;
      }
    } catch ($p) {
      var e = $p;
      if (this.d7_1 === 2) {
        throw e;
      } else {
        this.c7_1 = this.d7_1;
        this.f7_1 = e;
      }
    }
   while (true);
};
var SceneFraming$instance;
function SceneFraming() {
  this.n27_1 = 360;
  this.o27_1 = 290;
  this.p27_1 = 150;
  this.q27_1 = 360;
  this.r27_1 = 190;
  this.s27_1 = 96;
}
protoOf(SceneFraming).t27 = function (width, full) {
  return full ? imul(width, 150) / 216 | 0 : width;
};
function sceneMoment(weather, dayOfWeek, hour) {
  switch (weather.z1_1) {
    case 0:
      var tmp = SceneWeather$CLEAR$getInstance();
      break;
    case 1:
      tmp = SceneWeather$CLOUDY$getInstance();
      break;
    case 2:
      tmp = SceneWeather$RAIN$getInstance();
      break;
    case 3:
      tmp = SceneWeather$SNOW$getInstance();
      break;
    default:
      throwNoWhenBranchMatchedException(weather);
      break;
  }
  var sky = tmp;
  var tmp1_subject = DayLife$instance.c1u(dayOfWeek, hour);
  switch (tmp1_subject.z1_1) {
    case 0:
      var tmp_0 = DayRoutine$SLEEP$getInstance();
      break;
    case 1:
      tmp_0 = DayRoutine$COFFEE$getInstance();
      break;
    case 2:
      tmp_0 = DayRoutine$WORK$getInstance();
      break;
    case 3:
      tmp_0 = DayRoutine$WANDER$getInstance();
      break;
    case 4:
      tmp_0 = DayRoutine$WINE$getInstance();
      break;
    default:
      throwNoWhenBranchMatchedException(tmp1_subject);
      break;
  }
  var routine = tmp_0;
  return new SceneMoment(sky, routine);
}
//region block: init
IslandShop$Shelf$static_init_state = 1;
LookChoice$Companion$instance = new LookChoice$Companion();
properties_initialized_PackArtMapper_kt_kswdqd = 1;
SceneFraming$instance = new SceneFraming();
//endregion
//region block: exports
export {
  IslandPlay$Host as IslandPlay$Hostupp73ox29hgy,
  IslandPlay as IslandPlay12niv1ovfcu3r,
  LookChoice$Own as LookChoice$Own3fficmu2fqe11,
  islandRedraws as islandRedrawsuwa3b50j9mcn,
  get_packKey as get_packKey19a9jou8t37zl,
  sceneMoment as sceneMoment1ncha0yc0062s,
  toObject as toObject1flpqnx282sgg,
  IslandShop$getInstance as IslandShop$getInstance2cg0u8sukzzo8,
  LookChoice$Companion$instance as LookChoice$Companion$instance10n2m815arxl3,
  SceneFraming$instance as SceneFraming$instance1qfdl06cwgn62,
  recipes as recipes2ax1ngtrdw1bk,
  sceneRecipe as sceneRecipe2im6tcjaycamy,
  move$default as move$default3gbap6k9zz23x,
  tap$default as tap$default2bamkjjavyp9q,
};
//endregion

//# sourceMappingURL=luma-launcher-feature-livingscene.mjs.map
